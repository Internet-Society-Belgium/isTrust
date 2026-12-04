import * as x509 from "@peculiar/x509";

const DAY = 24 * 60 * 60 * 1000;

export const RSA = {
  name: "RSASSA-PKCS1-v1_5",
  hash: "SHA-256",
  publicExponent: new Uint8Array([1, 0, 1]),
  modulusLength: 2048,
};

// AlgorithmIdentifier for sha256WithRSAEncryption, NULL parameters.
const SHA256_RSA = new Uint8Array([
  0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b,
  0x05, 0x00,
]);

export const REVOKED_SERIAL = new Uint8Array([0x0a, 0x01]);
export const REVOKED_AT = new Date("2026-01-02T03:04:05Z");

function der(tag: number, ...parts: Uint8Array[]) {
  return der_of(tag, parts);
}

// Takes an array: spreading 400k entries overflows the call stack.
function der_of(tag: number, parts: Uint8Array[]) {
  const length = parts.reduce((total, part) => total + part.length, 0);
  const header = [tag];
  if (length < 0x80) {
    header.push(length);
  } else {
    const bytes: number[] = [];
    for (let n = length; n > 0; n = Math.floor(n / 256)) bytes.unshift(n % 256);
    header.push(0x80 | bytes.length, ...bytes);
  }
  const out = new Uint8Array(header.length + length);
  out.set(header);
  let offset = header.length;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function utc_time(date: Date) {
  const text = date.toISOString().replace(/[-:T]/g, "").slice(2, 14) + "Z";
  return der(0x17, new TextEncoder().encode(text));
}

export const ECDSA = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };

// A self-signed test CA, valid for a year.
export async function make_ca(
  algorithm: typeof RSA | typeof ECDSA = RSA,
  name = "CN=isTrust Test CA, O=isTrust, C=BE",
) {
  const keys = await crypto.subtle.generateKey(algorithm, false, [
    "sign",
    "verify",
  ]);
  const cert = await x509.X509CertificateGenerator.createSelfSigned({
    name,
    keys,
    signingAlgorithm: algorithm,
    notBefore: new Date(Date.now() - DAY),
    notAfter: new Date(Date.now() + 365 * DAY),
    extensions: [new x509.BasicConstraintsExtension(true, undefined, true)],
  });
  return { cert, keys, algorithm };
}

// A CRL as large as a big CA's, built byte by byte: X509CrlGenerator would
// need the large ASN.1 tree the scanner avoids. `entries` serials, then
// REVOKED_SERIAL last, so a lookup has to scan them all.
export async function make_large_crl(
  ca: Awaited<ReturnType<typeof make_ca>>,
  entries: number,
) {
  const revocationDate = utc_time(REVOKED_AT);
  const list: Uint8Array[] = [];
  for (let i = 0; i < entries; i += 1) {
    const serial = new Uint8Array([0x01, i >> 16, (i >> 8) & 0xff, i & 0xff]);
    list.push(der(0x30, der(0x02, serial), revocationDate));
  }
  list.push(der(0x30, der(0x02, REVOKED_SERIAL), revocationDate));

  const tbs = der(
    0x30,
    der(0x02, new Uint8Array([1])),
    SHA256_RSA,
    new Uint8Array(ca.cert.subjectName.toArrayBuffer()),
    utc_time(new Date(Date.now() - DAY)),
    utc_time(new Date(Date.now() + 7 * DAY)),
    der_of(0x30, list),
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign(RSA.name, ca.keys.privateKey, tbs),
  );
  return der(0x30, tbs, SHA256_RSA, der(0x03, new Uint8Array([0]), signature));
}
