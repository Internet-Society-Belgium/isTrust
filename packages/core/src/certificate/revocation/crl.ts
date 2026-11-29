import { AsnConvert } from "@peculiar/asn1-schema";
import {
  AlgorithmIdentifier,
  Extension,
  Extensions,
  RevokedCertificate,
  Time,
} from "@peculiar/asn1-x509";
import * as x509 from "@peculiar/x509";

// A CRL read straight from its DER bytes. Building a full ASN.1 tree costs
// about 150 times the file size in memory: a 10 MB CRL from a large CA runs out
// of memory. Only the header is decoded, the entries are scanned in place.
type Bytes = Uint8Array<ArrayBuffer>;

export interface Crl {
  raw: Bytes;
  tbs: Bytes;
  signatureAlgorithm: Bytes;
  signature: Bytes;
  issuer: Bytes;
  thisUpdate: Date;
  nextUpdate?: Date;
  extensions: Extension[];
  // Bounds of the revokedCertificates value, absent when nothing is revoked.
  revoked?: { start: number; end: number };
}

const SEQUENCE = 0x30;
const INTEGER = 0x02;
const BIT_STRING = 0x03;
const UTC_TIME = 0x17;
const GENERALIZED_TIME = 0x18;
const EXTENSIONS = 0xa0;

// One DER element at `start`: its tag, and the bounds of its value.
function read_element(raw: Uint8Array, start: number, limit: number) {
  if (start + 2 > limit) throw new Error("CRL: truncated");
  const tag = raw[start] ?? 0;
  if ((tag & 0x1f) === 0x1f) throw new Error("CRL: unsupported tag");

  let length = raw[start + 1] ?? 0;
  let value = start + 2;
  if (length & 0x80) {
    const size = length & 0x7f;
    if (size === 0 || size > 4) throw new Error("CRL: bad length");
    if (value + size > limit) throw new Error("CRL: truncated");
    length = 0;
    for (let i = 0; i < size; i += 1) {
      length = length * 256 + (raw[value + i] ?? 0);
    }
    value += size;
  }

  const end = value + length;
  if (end > limit) throw new Error("CRL: truncated");
  return { tag, start, value, end };
}

function expect_tag(element: { tag: number }, tag: number) {
  if (element.tag !== tag) throw new Error("CRL: unexpected element");
}

function is_time(tag: number) {
  return tag === UTC_TIME || tag === GENERALIZED_TIME;
}

function parse_time(raw: Uint8Array, element: { start: number; end: number }) {
  return AsnConvert.parse(
    raw.slice(element.start, element.end),
    Time,
  ).getTime();
}

// CertificateList and TBSCertList, RFC 5280 section 5.1.
export function parse_crl(raw: Bytes): Crl {
  const list = read_element(raw, 0, raw.length);
  expect_tag(list, SEQUENCE);
  if (list.end !== raw.length) throw new Error("CRL: trailing data");

  const tbs = read_element(raw, list.value, list.end);
  expect_tag(tbs, SEQUENCE);
  const algorithm = read_element(raw, tbs.end, list.end);
  expect_tag(algorithm, SEQUENCE);
  const signature = read_element(raw, algorithm.end, list.end);
  expect_tag(signature, BIT_STRING);
  if (signature.end !== list.end) throw new Error("CRL: trailing data");
  if (raw[signature.value] !== 0) throw new Error("CRL: bad signature");

  let element = read_element(raw, tbs.value, tbs.end);
  const next_element = () => {
    if (element.end >= tbs.end) return undefined;
    element = read_element(raw, element.end, tbs.end);
    return element;
  };

  if (element.tag === INTEGER) next_element(); // version
  expect_tag(element, SEQUENCE);
  const innerAlgorithm = raw.subarray(element.start, element.end);
  const signatureAlgorithm = raw.subarray(algorithm.start, algorithm.end);
  if (!bytes_equal(innerAlgorithm, signatureAlgorithm)) {
    throw new Error("CRL: signature algorithms differ");
  }

  const issuer = next_element();
  if (issuer === undefined) throw new Error("CRL: truncated");
  expect_tag(issuer, SEQUENCE);

  const thisUpdate = next_element();
  if (thisUpdate === undefined || !is_time(thisUpdate.tag)) {
    throw new Error("CRL: no thisUpdate");
  }

  const crl: Crl = {
    raw,
    tbs: raw.subarray(tbs.start, tbs.end),
    signatureAlgorithm,
    signature: raw.subarray(signature.value + 1, signature.end),
    issuer: raw.subarray(issuer.start, issuer.end),
    thisUpdate: parse_time(raw, thisUpdate),
    extensions: [],
  };

  let field = next_element();
  if (field !== undefined && is_time(field.tag)) {
    crl.nextUpdate = parse_time(raw, field);
    field = next_element();
  }
  if (field?.tag === SEQUENCE) {
    crl.revoked = { start: field.value, end: field.end };
    field = next_element();
  }
  if (field?.tag === EXTENSIONS) {
    crl.extensions = AsnConvert.parse(
      raw.slice(field.value, field.end),
      Extensions,
    );
    field = next_element();
  }
  if (field !== undefined) throw new Error("CRL: unexpected element");

  return crl;
}

// The entry for a serial number (the INTEGER value bytes), decoded only when
// it matches.
export function find_entry(crl: Crl, serial: Uint8Array) {
  if (crl.revoked === undefined) return undefined;

  const { start, end } = crl.revoked;
  for (let i = start; i < end;) {
    const entry = read_element(crl.raw, i, end);
    expect_tag(entry, SEQUENCE);
    const number = read_element(crl.raw, entry.value, entry.end);
    expect_tag(number, INTEGER);

    if (bytes_equal(crl.raw.subarray(number.value, number.end), serial)) {
      return AsnConvert.parse(
        crl.raw.slice(entry.start, entry.end),
        RevokedCertificate,
      );
    }
    i = entry.end;
  }
}

const SIGNATURE_ALGORITHMS: Partial<
  Record<string, { name: string; hash: string }>
> = {
  "1.2.840.113549.1.1.11": { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
  "1.2.840.113549.1.1.12": { name: "RSASSA-PKCS1-v1_5", hash: "SHA-384" },
  "1.2.840.10045.4.3.2": { name: "ECDSA", hash: "SHA-256" },
  "1.2.840.10045.4.3.3": { name: "ECDSA", hash: "SHA-384" },
};

const CURVE_SIZES: Partial<Record<string, number>> = {
  "P-256": 32,
  "P-384": 48,
};

// Checks the CRL signature over the raw tbsCertList bytes. Any other
// algorithm (RSA-PSS, Ed25519) is not supported and fails.
export async function verify_crl(crl: Crl, issuer: x509.X509Certificate) {
  const { algorithm } = AsnConvert.parse(
    crl.signatureAlgorithm.slice(),
    AlgorithmIdentifier,
  );
  const signatureAlgorithm = SIGNATURE_ALGORITHMS[algorithm];
  if (signatureAlgorithm === undefined) return false;

  const keyAlgorithm = issuer.publicKey.algorithm as EcKeyAlgorithm;
  if (keyAlgorithm.name !== signatureAlgorithm.name) return false;

  if (signatureAlgorithm.name === "ECDSA") {
    const size = CURVE_SIZES[keyAlgorithm.namedCurve];
    if (size === undefined) return false;
    const key = await issuer.publicKey.export(
      { name: "ECDSA", namedCurve: keyAlgorithm.namedCurve },
      ["verify"],
    );
    return await crypto.subtle.verify(
      { name: "ECDSA", hash: signatureAlgorithm.hash },
      key,
      ecdsa_raw(crl.signature, size),
      crl.tbs,
    );
  }

  const key = await issuer.publicKey.export(
    { name: signatureAlgorithm.name, hash: signatureAlgorithm.hash },
    ["verify"],
  );
  return await crypto.subtle.verify(
    signatureAlgorithm.name,
    key,
    crl.signature,
    crl.tbs,
  );
}

// X.509 stores ECDSA signatures as SEQUENCE { r, s }, WebCrypto wants r || s.
function ecdsa_raw(der: Bytes, size: number) {
  const sequence = read_element(der, 0, der.length);
  expect_tag(sequence, SEQUENCE);
  const r = read_element(der, sequence.value, sequence.end);
  const s = read_element(der, r.end, sequence.end);

  const out = new Uint8Array(size * 2);
  for (const [i, integer] of [r, s].entries()) {
    expect_tag(integer, INTEGER);
    let value = der.subarray(integer.value, integer.end);
    while (value.length > size && value[0] === 0) value = value.subarray(1);
    if (value.length > size) throw new Error("CRL: bad ECDSA signature");
    out.set(value, (i + 1) * size - value.length);
  }
  return out;
}

export function bytes_equal(a: Uint8Array, b: Uint8Array) {
  if (a.byteLength !== b.byteLength) return false;
  for (let i = 0; i < a.byteLength; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
