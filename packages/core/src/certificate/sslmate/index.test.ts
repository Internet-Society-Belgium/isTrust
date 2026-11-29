import * as x509 from "@peculiar/x509";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { get_data } from ".";

const ALGORITHM = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
const DAY = 24 * 60 * 60 * 1000;

let certDer: string;

beforeAll(async () => {
  const caKeys = await crypto.subtle.generateKey(ALGORITHM, false, [
    "sign",
    "verify",
  ]);
  const ca = await x509.X509CertificateGenerator.createSelfSigned({
    name: "CN=isTrust Test CA, O=isTrust, C=BE",
    keys: caKeys,
    signingAlgorithm: ALGORITHM,
    notBefore: new Date(Date.now() - DAY),
    notAfter: new Date(Date.now() + 365 * DAY),
    extensions: [new x509.BasicConstraintsExtension(true, undefined, true)],
  });
  const leafKeys = await crypto.subtle.generateKey(ALGORITHM, false, [
    "sign",
    "verify",
  ]);
  const leaf = await x509.X509CertificateGenerator.create({
    serialNumber: "0a01",
    subject: "CN=example.test",
    issuer: ca.subjectName,
    publicKey: leafKeys.publicKey,
    signingKey: caKeys.privateKey,
    signingAlgorithm: ALGORITHM,
    notBefore: new Date(Date.now() - DAY),
    notAfter: new Date(Date.now() + 90 * DAY),
    extensions: [
      new x509.ExtendedKeyUsageExtension([x509.ExtendedKeyUsage.serverAuth]),
      new x509.SubjectAlternativeNameExtension([
        { type: "dns", value: "example.test" },
      ]),
    ],
  });
  certDer = leaf.toString("base64");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function issuance(revoked: boolean | null, revocation?: object) {
  return {
    dns_names: ["example.test"],
    not_before: new Date(Date.now() - DAY).toISOString(),
    not_after: new Date(Date.now() + 90 * DAY).toISOString(),
    revoked,
    ...(revocation !== undefined ? { revocation } : {}),
    cert_der: certDer,
  };
}

function serve(issuances: object[]) {
  const fetchMock = vi.fn(() =>
    Promise.resolve(new Response(JSON.stringify(issuances))),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

test("reads the revocation reason and time", async () => {
  const fetchMock = serve([
    issuance(true, { time: "2026-09-15T21:01:24Z", reason: 1 }),
  ]);

  const [data] = await get_data("example.test");

  expect(String(fetchMock.mock.calls[0])).toContain("expand=revocation");
  expect(data.verified).toBe(false);
  expect(data.revocation).toStrictEqual({
    reason: "keyCompromise",
    date: "2026-09-15T21:01:24.000Z",
  });
});

test("a revocation without a reason is unspecified", async () => {
  serve([issuance(true, { time: "2026-09-15T21:01:24Z", reason: null })]);

  const [data] = await get_data("example.test");

  expect(data.revocation?.reason).toBe("unspecified");
});

test("no revocation for a good or unchecked certificate", async () => {
  serve([issuance(false, { time: null, reason: null }), issuance(null)]);

  const data = await get_data("example.test");

  expect(data.map(({ verified }) => verified)).toStrictEqual([true, undefined]);
  expect(data.map(({ revocation }) => revocation)).toStrictEqual([
    undefined,
    undefined,
  ]);
});
