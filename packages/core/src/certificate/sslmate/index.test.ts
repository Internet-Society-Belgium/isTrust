import * as x509 from "@peculiar/x509";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { get_data } from ".";
import { ECDSA, make_ca } from "../../../vitest.crl";

const DAY = 24 * 60 * 60 * 1000;

let certDer: string;

beforeAll(async () => {
  const ca = await make_ca(ECDSA);
  const leafKeys = await crypto.subtle.generateKey(ECDSA, false, [
    "sign",
    "verify",
  ]);
  const leaf = await x509.X509CertificateGenerator.create({
    serialNumber: "0a01",
    subject: "CN=example.test",
    issuer: ca.cert.subjectName,
    publicKey: leafKeys.publicKey,
    signingKey: ca.keys.privateKey,
    signingAlgorithm: ECDSA,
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
  expect(data.revocation).toStrictEqual({
    status: "revoked",
    reason: "keyCompromise",
    date: "2026-09-15T21:01:24.000Z",
  });
});

test("a revocation without a reason is unspecified", async () => {
  serve([issuance(true, { time: "2026-09-15T21:01:24Z", reason: null })]);

  const [data] = await get_data("example.test");

  expect(data.revocation).toStrictEqual({
    status: "revoked",
    reason: "unspecified",
    date: "2026-09-15T21:01:24.000Z",
  });
});

test("a certificate on hold is unknown", async () => {
  serve([issuance(true, { time: "2026-09-15T21:01:24Z", reason: 6 })]);

  const [data] = await get_data("example.test");

  expect(data.revocation).toStrictEqual({ status: "unknown" });
});

test("good, and unknown when Certspotter didn't check", async () => {
  serve([issuance(false, { time: null, reason: null }), issuance(null)]);

  const data = await get_data("example.test");

  expect(data.map(({ revocation }) => revocation)).toStrictEqual([
    { status: "good" },
    { status: "unknown" },
  ]);
});
