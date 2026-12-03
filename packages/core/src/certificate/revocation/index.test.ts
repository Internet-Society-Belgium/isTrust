import { AsnConvert } from "@peculiar/asn1-schema";
import {
  DistributionPointName,
  GeneralName,
  id_ce_issuingDistributionPoint,
  IssuingDistributionPoint,
} from "@peculiar/asn1-x509";
import * as x509 from "@peculiar/x509";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { check_revocation } from ".";
import { memory_cache } from "../../../vitest.cache";
import { ECDSA, make_ca, make_large_crl } from "../../../vitest.crl";

const ALGORITHM = ECDSA;
const DAY = 24 * 60 * 60 * 1000;

type Keys = CryptoKeyPair;

let caKeys: Keys;
let otherKeys: Keys;
let ca: x509.X509Certificate;

beforeAll(async () => {
  ({ cert: ca, keys: caKeys } = await make_ca(ALGORITHM));
  otherKeys = await crypto.subtle.generateKey(ALGORITHM, false, [
    "sign",
    "verify",
  ]);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// Each test uses its own URLs: fetched CRLs are kept in memory per module.
let counter = 0;
function urls() {
  counter += 1;
  return {
    crl: `http://crl.test/${counter.toString()}.crl`,
    issuer: `http://ca.test/${counter.toString()}.der`,
  };
}

interface Authority {
  cert: x509.X509Certificate;
  keys: Keys;
  algorithm: Algorithm;
}

async function make_leaf(
  serialNumber: string,
  { crl, issuer }: { crl?: string | string[]; issuer?: string },
  authority: Authority = { cert: ca, keys: caKeys, algorithm: ALGORITHM },
) {
  const leafKeys = await crypto.subtle.generateKey(ALGORITHM, false, [
    "sign",
    "verify",
  ]);
  const extensions: x509.Extension[] = [];
  if (crl !== undefined) {
    extensions.push(
      new x509.CRLDistributionPointsExtension(
        typeof crl === "string" ? [crl] : crl,
      ),
    );
  }
  if (issuer !== undefined) {
    extensions.push(
      new x509.AuthorityInfoAccessExtension({ caIssuers: issuer }),
    );
  }
  return await x509.X509CertificateGenerator.create({
    serialNumber,
    subject: "CN=example.test, O=Example Org, C=BE",
    issuer: authority.cert.subjectName,
    publicKey: leafKeys.publicKey,
    signingKey: authority.keys.privateKey,
    signingAlgorithm: authority.algorithm,
    notBefore: new Date(Date.now() - DAY),
    notAfter: new Date(Date.now() + 90 * DAY),
    extensions,
  });
}

function idp_extension(url: string) {
  const idp = new IssuingDistributionPoint({
    distributionPoint: new DistributionPointName({
      fullName: [new GeneralName({ uniformResourceIdentifier: url })],
    }),
    onlyContainsUserCerts: true,
  });
  return new x509.Extension(
    id_ce_issuingDistributionPoint,
    true,
    AsnConvert.serialize(idp),
  );
}

async function make_crl({
  idp,
  entries = [],
  signingKey = caKeys.privateKey,
  thisUpdate = new Date(Date.now() - DAY),
  nextUpdate = new Date(Date.now() + 7 * DAY),
}: {
  idp?: string;
  entries?: x509.X509CrlEntryParams[];
  signingKey?: CryptoKey;
  thisUpdate?: Date;
  nextUpdate?: Date;
}) {
  return await x509.X509CrlGenerator.create({
    issuer: ca.subjectName,
    thisUpdate,
    nextUpdate,
    entries,
    extensions: idp !== undefined ? [idp_extension(idp)] : [],
    signingKey,
    signingAlgorithm: ALGORITHM,
  });
}

// Serves the given bodies by URL. Anything else, including the https://
// variant tried first, is a 404.
function mock_fetch(routes: Partial<Record<string, ArrayBuffer | Uint8Array>>) {
  const fetchMock = vi.fn((url: string) => {
    const body = routes[url];
    if (body === undefined) {
      return Promise.resolve(new Response(null, { status: 404 }));
    }
    return Promise.resolve(new Response(new Uint8Array(body)));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("check_revocation", () => {
  test("good", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({
      idp: u.crl,
      entries: [
        { serialNumber: "0b02", reason: x509.X509CrlReason.superseded },
      ],
    });
    const fetchMock = mock_fetch({
      [u.issuer]: ca.rawData,
      [u.crl]: crl.rawData,
    });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "good",
    });
    // https:// first, then the original http:// URL.
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(
      expect.arrayContaining([
        u.crl.replace("http://", "https://"),
        u.crl,
        u.issuer.replace("http://", "https://"),
        u.issuer,
      ]),
    );
  });

  test("prefers https://", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({ idp: u.crl });
    const fetchMock = mock_fetch({
      [u.issuer.replace("http://", "https://")]: ca.rawData,
      [u.crl.replace("http://", "https://")]: crl.rawData,
    });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "good",
    });
    // Both https:// URLs answer, so no http:// URL is requested.
    expect(fetchMock.mock.calls.map(([url]) => url).sort()).toStrictEqual(
      [
        u.issuer.replace("http://", "https://"),
        u.crl.replace("http://", "https://"),
      ].sort(),
    );
  });

  test("revoked", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const revocationDate = new Date("2026-01-02T03:04:05.000Z");
    const crl = await make_crl({
      idp: u.crl,
      entries: [
        {
          serialNumber: "0a01",
          revocationDate,
          reason: x509.X509CrlReason.keyCompromise,
        },
      ],
    });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "revoked",
      reason: "keyCompromise",
      date: "2026-01-02T03:04:05.000Z",
    });
  });

  // The invalidity date dates a key compromise, the revocation date an
  // infraction: when the CA sanctioned it.
  test.each([
    ["keyCompromise", "2025-12-25T00:00:00.000Z"],
    ["privilegeWithdrawn", "2026-01-02T00:00:00.000Z"],
  ] as const)("%s is dated %s", async (reason, date) => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({
      entries: [
        {
          serialNumber: "0a01",
          revocationDate: new Date("2026-01-02T00:00:00.000Z"),
          invalidity: new Date("2025-12-25T00:00:00.000Z"),
          reason: x509.X509CrlReason[reason],
        },
      ],
    });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "revoked",
      reason,
      date,
    });
  });

  test("a certificate on hold is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({
      entries: [
        {
          serialNumber: "0a01",
          revocationDate: new Date("2026-01-02T00:00:00.000Z"),
          reason: x509.X509CrlReason.certificateHold,
        },
      ],
    });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "unknown",
    });
  });

  test("IDP URL matches regardless of host case", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({ idp: u.crl.replace("crl.test", "CRL.TEST") });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "good",
    });
  });

  test.each([
    {
      name: "ECDSA P-384 SHA-384",
      generate: { name: "ECDSA", namedCurve: "P-384" },
      sign: { name: "ECDSA", hash: "SHA-384" },
    },
    {
      name: "RSA SHA-384",
      generate: {
        name: "RSASSA-PKCS1-v1_5",
        hash: "SHA-384",
        publicExponent: new Uint8Array([1, 0, 1]),
        modulusLength: 2048,
      },
      sign: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-384" },
    },
  ])("verifies a $name CRL", async ({ generate, sign }) => {
    const keys = await crypto.subtle.generateKey(generate, false, [
      "sign",
      "verify",
    ]);
    const authority = await x509.X509CertificateGenerator.createSelfSigned({
      name: "CN=isTrust Algorithm Test CA, O=isTrust, C=BE",
      keys,
      signingAlgorithm: sign,
      notBefore: new Date(Date.now() - DAY),
      notAfter: new Date(Date.now() + 365 * DAY),
    });
    const u = urls();
    const leaf = await make_leaf("0a01", u, {
      cert: authority,
      keys,
      algorithm: sign,
    });
    const crl = await x509.X509CrlGenerator.create({
      issuer: authority.subjectName,
      thisUpdate: new Date(Date.now() - DAY),
      nextUpdate: new Date(Date.now() + 7 * DAY),
      entries: [
        {
          serialNumber: "0a01",
          revocationDate: new Date("2026-01-02T03:04:05.000Z"),
          reason: x509.X509CrlReason.keyCompromise,
        },
      ],
      signingKey: keys.privateKey,
      signingAlgorithm: sign,
    });
    mock_fetch({ [u.issuer]: authority.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "revoked",
      reason: "keyCompromise",
      date: "2026-01-02T03:04:05.000Z",
    });
  });

  test("CRL shard for another distribution point is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({
      idp: "http://crl.test/other.crl",
      entries: [{ serialNumber: "0a01" }],
    });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "unknown",
    });
  });

  test("CRL signed by another key is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({
      idp: u.crl,
      signingKey: otherKeys.privateKey,
    });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "unknown",
    });
  });

  test("issuer certificate that did not sign the leaf is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({ idp: u.crl });
    const impostor = await x509.X509CertificateGenerator.createSelfSigned({
      name: ca.subject,
      keys: otherKeys,
      signingAlgorithm: ALGORITHM,
    });
    mock_fetch({ [u.issuer]: impostor.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "unknown",
    });
  });

  test("stale CRL is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({
      idp: u.crl,
      thisUpdate: new Date(Date.now() - 10 * DAY),
      nextUpdate: new Date(Date.now() - DAY),
    });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    const cache = memory_cache();
    expect(await check_revocation(leaf, cache)).toStrictEqual({
      status: "unknown",
    });
    // Not cached: the next check fetches the CRL again, and finds a fresh one.
    expect(cache.data.size).toBe(0);
    const fresh = await make_crl({ idp: u.crl });
    const fetchMock = mock_fetch({ [u.crl]: fresh.rawData });
    expect(await check_revocation(leaf, cache)).toStrictEqual({
      status: "good",
    });
    expect(fetchMock).toHaveBeenCalledWith(u.crl, expect.anything());
  });

  test("CRL from the future is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({
      idp: u.crl,
      thisUpdate: new Date(Date.now() + DAY),
      nextUpdate: new Date(Date.now() + 7 * DAY),
    });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "unknown",
    });
  });

  test("no CRL distribution point is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", { issuer: u.issuer });
    const fetchMock = mock_fetch({});

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "unknown",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("oversized CRL is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({ idp: u.crl });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    expect(
      await check_revocation(leaf, memory_cache(), {
        maxSize: crl.rawData.byteLength - 1,
      }),
    ).toStrictEqual({ status: "unknown" });
  });

  test("oversized streamed body without Content-Length is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    // An endless body: only the size cap can end it.
    let pulled = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        controller.enqueue(new Uint8Array(1024));
      },
    });
    const crlHttps = u.crl.replace("http://", "https://");
    const fetchMock = vi.fn((input: string) => {
      if (input === u.issuer.replace("http://", "https://")) {
        return Promise.resolve(new Response(ca.rawData));
      }
      if (input === crlHttps) return Promise.resolve(new Response(endless));
      return Promise.resolve(new Response(null, { status: 404 }));
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(
      await check_revocation(leaf, memory_cache(), { maxSize: 10 * 1024 }),
    ).toStrictEqual({ status: "unknown" });
    // The stream was read, and stopped right past the limit.
    expect(fetchMock).toHaveBeenCalledWith(crlHttps, expect.anything());
    expect(pulled).toBeGreaterThan(0);
    expect(pulled).toBeLessThan(20);
  });

  test("accepts an IDP without a distribution point", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    // Such a CRL covers every certificate of the CA (RFC 5280, 5.2.5).
    const idp = new x509.Extension(
      id_ce_issuingDistributionPoint,
      true,
      AsnConvert.serialize(
        new IssuingDistributionPoint({ onlyContainsUserCerts: true }),
      ),
    );
    const crl = await x509.X509CrlGenerator.create({
      issuer: ca.subjectName,
      thisUpdate: new Date(Date.now() - DAY),
      nextUpdate: new Date(Date.now() + 7 * DAY),
      extensions: [idp],
      signingKey: caKeys.privateKey,
      signingAlgorithm: ALGORITHM,
    });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "good",
    });
  });

  test("falls back to a mirror CRL URL", async () => {
    const u = urls();
    const mirror = u.crl.replace("crl.test", "crl-mirror.test");
    const leaf = await make_leaf("0a01", {
      crl: [u.crl, mirror],
      issuer: u.issuer,
    });
    // The CRL names only the mirror, which is still one of the cert's URLs.
    const crl = await make_crl({ idp: mirror });
    const fetchMock = mock_fetch({
      [u.issuer]: ca.rawData,
      [mirror]: crl.rawData,
    });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "good",
    });
    expect(fetchMock).toHaveBeenCalledWith(u.crl, expect.anything());
  });

  test("gives http:// the time https:// did not use", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({ idp: u.crl });
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.startsWith("https://")) {
          return Promise.resolve(new Response(null, { status: 404 }));
        }
        const body = url === u.issuer ? ca.rawData : crl.rawData;
        // Slower than half the budget: only the leftover time lets it finish.
        return new Promise<Response>((resolve) => {
          setTimeout(() => {
            resolve(new Response(body));
          }, 150);
        });
      }),
    );

    expect(
      await check_revocation(leaf, memory_cache(), { timeout: 200 }),
    ).toStrictEqual({ status: "good" });
  });

  test("timeout is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_input: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
          }),
      ),
    );

    const start = performance.now();
    expect(
      await check_revocation(leaf, memory_cache(), { timeout: 200 }),
    ).toStrictEqual({ status: "unknown" });
    // https:// and http:// share one timeout, not one each.
    expect(performance.now() - start).toBeLessThan(350);
  });

  test("reuses the cached verdict", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({
      idp: u.crl,
      entries: [
        {
          serialNumber: "0a01",
          revocationDate: new Date("2026-01-02T03:04:05.000Z"),
          reason: x509.X509CrlReason.keyCompromise,
        },
      ],
    });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    const cache = memory_cache();
    const first = await check_revocation(leaf, cache);
    expect(first).toStrictEqual({
      status: "revoked",
      reason: "keyCompromise",
      date: "2026-01-02T03:04:05.000Z",
    });

    // The cached entry is small: never the CRL itself.
    const values = [...cache.data.values()];
    expect(values).toHaveLength(1);
    const [value] = values;
    expect(value.length).toBeLessThan(200);
    const { expires } = JSON.parse(value) as { expires: number };
    expect(expires).toBeLessThanOrEqual(Date.now() + DAY);

    const fetchMock = mock_fetch({});
    expect(await check_revocation(leaf, cache)).toStrictEqual(first);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("ignores an expired cached verdict", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const cache = memory_cache();
    await cache.set(
      `certificate_revocation_${leaf.issuer}_${leaf.serialNumber}`,
      JSON.stringify({ status: "revoked", expires: Date.now() - 1 }),
    );
    const crl = await make_crl({ idp: u.crl });
    mock_fetch({ [u.issuer]: ca.rawData, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, cache)).toStrictEqual({
      status: "good",
    });
  });

  test("reads the issuer from a PKCS#7 bundle", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({ idp: u.crl });
    const root = await x509.X509CertificateGenerator.createSelfSigned({
      name: "CN=isTrust Test Root",
      keys: otherKeys,
      signingAlgorithm: ALGORITHM,
    });
    // Same subject as the CA, another key: like a cross-signed certificate.
    const crossSigned = await x509.X509CertificateGenerator.createSelfSigned({
      name: ca.subject,
      keys: otherKeys,
      signingAlgorithm: ALGORITHM,
    });
    const bundle = new x509.X509Certificates([root, crossSigned, ca]).export(
      "raw",
    );
    mock_fetch({ [u.issuer]: bundle, [u.crl]: crl.rawData });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "good",
    });
  });

  test("caches unknown for an hour", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    mock_fetch({});

    const cache = memory_cache();
    expect(await check_revocation(leaf, cache)).toStrictEqual({
      status: "unknown",
    });
    const [value] = [...cache.data.values()];
    const { expires } = JSON.parse(value) as { expires: number };
    expect(expires).toBeGreaterThan(Date.now() + 59 * 60 * 1000);
    expect(expires).toBeLessThanOrEqual(Date.now() + 60 * 60 * 1000);

    const fetchMock = mock_fetch({});
    expect(await check_revocation(leaf, cache)).toStrictEqual({
      status: "unknown",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("truncated CRL is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({ idp: u.crl });
    mock_fetch({
      [u.issuer]: ca.rawData,
      [u.crl]: crl.rawData.slice(0, crl.rawData.byteLength - 5),
    });

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "unknown",
    });
  });

  test("not enough memory for the announced body is unknown", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({ idp: u.crl });
    let cancelled = false;
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url === u.issuer) return Promise.resolve(new Response(ca.rawData));
        if (url === u.crl) {
          const body = new ReadableStream<Uint8Array>({
            cancel() {
              cancelled = true;
            },
          });
          return Promise.resolve(
            new Response(body, {
              headers: { "content-length": crl.rawData.byteLength.toString() },
            }),
          );
        }
        return Promise.resolve(new Response(null, { status: 404 }));
      }),
    );
    // What Chromium reports when the heap is almost full.
    Object.defineProperty(performance, "memory", {
      configurable: true,
      value: { jsHeapSizeLimit: 1000, usedJSHeapSize: 900 },
    });

    try {
      expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
        status: "unknown",
      });
    } finally {
      Reflect.deleteProperty(performance, "memory");
    }
    expect(cancelled).toBe(true);
  });

  test("grows the buffer past a Content-Length that is too small", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    const crl = await make_crl({
      idp: u.crl,
      entries: [{ serialNumber: "0a01" }],
    });
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url === u.issuer) return Promise.resolve(new Response(ca.rawData));
        if (url === u.crl) {
          // A compressed response announces its compressed size.
          return Promise.resolve(
            new Response(crl.rawData, { headers: { "content-length": "10" } }),
          );
        }
        return Promise.resolve(new Response(null, { status: 404 }));
      }),
    );

    expect(await check_revocation(leaf, memory_cache())).toMatchObject({
      status: "revoked",
      reason: "unspecified",
    });
  });

  test("keeps at most maxSize bytes of CRLs in memory", async () => {
    const a = urls();
    const b = urls();
    const leafA = await make_leaf("0a01", a);
    const leafB = await make_leaf("0a02", b);
    // Larger than the issuer certificate, which maxSize also bounds.
    const entries = Array.from({ length: 50 }, (_, i) => ({
      serialNumber: (0x1000 + i).toString(16),
    }));
    const crlA = await make_crl({ idp: a.crl, entries });
    const crlB = await make_crl({ idp: b.crl, entries });
    expect(crlA.rawData.byteLength).toBeGreaterThan(ca.rawData.byteLength);
    const fetchMock = mock_fetch({
      [a.issuer]: ca.rawData,
      [b.issuer]: ca.rawData,
      [a.crl]: crlA.rawData,
      [b.crl]: crlB.rawData,
    });
    // Room for one of the two CRLs.
    const options = { maxSize: crlA.rawData.byteLength * 1.5 };
    const crlFetches = () =>
      fetchMock.mock.calls.filter(([url]) => url === a.crl).length;

    await check_revocation(leafA, memory_cache(), options);
    await check_revocation(leafA, memory_cache(), options);
    expect(crlFetches()).toBe(1);

    await check_revocation(leafB, memory_cache(), options);
    expect(
      await check_revocation(leafA, memory_cache(), options),
    ).toStrictEqual({ status: "good" });
    expect(crlFetches()).toBe(2);
  });

  test("cancels a body announced above the limit", async () => {
    const u = urls();
    const leaf = await make_leaf("0a01", u);
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      cancel() {
        cancelled = true;
      },
    });
    const crlHttps = u.crl.replace("http://", "https://");
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url === u.issuer.replace("http://", "https://")) {
          return Promise.resolve(new Response(ca.rawData));
        }
        if (url === crlHttps) {
          return Promise.resolve(
            new Response(body, { headers: { "content-length": "99999999" } }),
          );
        }
        return Promise.resolve(new Response(null, { status: 404 }));
      }),
    );

    expect(await check_revocation(leaf, memory_cache())).toStrictEqual({
      status: "unknown",
    });
    expect(cancelled).toBe(true);
  });
});

// Node only: this package has no Node types.
function heap_used() {
  const { process } = globalThis as unknown as {
    process: { memoryUsage: () => { heapUsed: number } };
  };
  return process.memoryUsage().heapUsed;
}

describe("check_revocation with a large RSA CRL", () => {
  test("finds a serial among 100k entries in bounded time and memory", async () => {
    const authority = await make_ca();
    const u = urls();
    const revokedLeaf = await make_leaf("0a01", u, authority);
    const goodLeaf = await make_leaf("0a02", u, authority);
    const crl = await make_large_crl(authority, 100_000);
    expect(crl.byteLength).toBeGreaterThan(2_000_000);
    mock_fetch({ [u.issuer]: authority.cert.rawData, [u.crl]: crl });

    const heapBefore = heap_used();
    const start = performance.now();
    expect(await check_revocation(revokedLeaf, memory_cache())).toStrictEqual({
      status: "revoked",
      reason: "unspecified",
      date: "2026-01-02T03:04:05.000Z",
    });
    expect(await check_revocation(goodLeaf, memory_cache())).toStrictEqual({
      status: "good",
    });
    expect(performance.now() - start).toBeLessThan(5_000);
    // A full ASN.1 tree of this CRL would take hundreds of MB.
    expect(heap_used() - heapBefore).toBeLessThan(64 * 1024 * 1024);
  });
});
