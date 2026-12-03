import { AsnConvert } from "@peculiar/asn1-schema";
import {
  Certificate,
  CRLReason,
  id_ce_cRLReasons,
  id_ce_invalidityDate,
  InvalidityDate,
  RevokedCertificate,
} from "@peculiar/asn1-x509";
import * as x509 from "@peculiar/x509";
import { Cache } from "../../type";
import { Crl, find_entry, parse_crl } from "./crl";
import { DEFAULT_MAX_SIZE, fetch_parsed } from "./fetch";
import {
  is_revocation_reason,
  revocation_reason,
  RevocationOptions,
  RevocationStatus,
} from "./type";
import { find_issuer, get_full_name_urls, is_valid_crl } from "./validate";

const CACHE_PREFIX = "certificate_revocation_";
const MAX_CACHE_DURATION = 24 * 60 * 60 * 1000;
// Unknown is retried after an hour: the failure may be transient, but a CRL
// can be 10 MB, too large to fetch again on every check.
const UNKNOWN_CACHE_DURATION = 60 * 60 * 1000;

// Fetched CRLs and issuer certificates are only kept in memory for the
// session: CRLs are too large for the Cache (localStorage). Only the
// most recent ones are kept: CRLs up to maxSize bytes in all, issuers up to
// MAX_ISSUER_BYTES.
const MAX_ISSUER_BYTES = 1024 * 1024;

const UNKNOWN: RevocationStatus = { status: "unknown" };
const crls = new Map<string, Memo<Crl>>();
const issuers = new Map<string, Memo<x509.X509Certificate[]>>();

// Checks a certificate against the CRL of its issuer. OCSP is not supported:
// a certificate without a CRL distribution point is "unknown".
export async function check_revocation(
  cert: x509.X509Certificate,
  cache: Cache,
  options: RevocationOptions = {},
): Promise<RevocationStatus> {
  const key = `${CACHE_PREFIX}${cert.issuer}_${cert.serialNumber}`;

  try {
    const cached = await get_cached(cache, key);
    if (cached !== undefined) return cached;

    const { result, expires } = await evaluate(cert, options);
    if (expires > Date.now()) {
      await cache.set(key, JSON.stringify({ ...result, expires }));
    }
    return result;
  } catch (error) {
    console.error(error);
    return UNKNOWN;
  }
}

async function evaluate(
  cert: x509.X509Certificate,
  options: RevocationOptions,
): Promise<{ result: RevocationStatus; expires: number }> {
  const now = new Date();
  const unknown = {
    result: UNKNOWN,
    expires: now.getTime() + UNKNOWN_CACHE_DURATION,
  };

  try {
    const crlUrls = get_crl_urls(cert);
    if (crlUrls.length === 0) return unknown;

    const issuerUrl = get_issuer_url(cert);
    if (issuerUrl === undefined) return unknown;

    const [candidates, found] = await Promise.all([
      memoize(
        issuers,
        issuerUrl,
        () => fetch_parsed(issuerUrl, options, parse_issuers),
        (certs) => certs.reduce((total, c) => total + c.rawData.byteLength, 0),
        MAX_ISSUER_BYTES,
      ),
      find_crl(crlUrls, options),
    ]);
    if (candidates === undefined || found === undefined) return unknown;
    const { crl, url } = found;

    const issuer = await find_issuer(candidates, cert);
    if (issuer === undefined) return unknown;

    if (crl.thisUpdate > now || (crl.nextUpdate ?? now) <= now) {
      // The CA may have published a fresh CRL since: fetch it again on the
      // next check, and don't cache the verdict.
      crls.delete(url);
      return { result: UNKNOWN, expires: now.getTime() };
    }
    if (!(await is_valid_crl(crl, issuer, cert, crlUrls))) return unknown;

    const entry = find_entry(crl, serial_of(cert));
    const result: RevocationStatus =
      entry === undefined ? { status: "good" } : revoked(entry);

    // A verdict holds until the CRL is replaced, at most 24 hours.
    // nextUpdate is defined: a CRL without it is rejected as stale above.
    const nextUpdate = crl.nextUpdate?.getTime() ?? now.getTime();
    const expires = Math.min(nextUpdate, now.getTime() + MAX_CACHE_DURATION);
    return { result, expires };
  } catch (error) {
    console.error(error);
    return unknown;
  }
}

// CAs often list mirrors (DigiCert: crl3 and crl4): use the first that works.
async function find_crl(urls: string[], options: RevocationOptions) {
  for (const url of urls) {
    const crl = await memoize(
      crls,
      url,
      () => fetch_parsed(url, options, (raw) => parse_crl(new Uint8Array(raw))),
      (loaded) => loaded.raw.byteLength,
      options.maxSize ?? DEFAULT_MAX_SIZE,
    );
    if (crl !== undefined) return { crl, url };
  }
}

// Some CAs (IdenTrust) serve a PKCS#7 bundle with the issuer and its root
// instead of one DER certificate.
function parse_issuers(raw: ArrayBuffer) {
  try {
    return [new x509.X509Certificate(raw)];
  } catch {
    return [...new x509.X509Certificates(raw)];
  }
}

function revoked(entry: RevokedCertificate): RevocationStatus {
  let code: number | undefined;
  let invalidity: Date | undefined;
  for (const extension of entry.crlEntryExtensions ?? []) {
    if (extension.extnID === id_ce_cRLReasons) {
      code = AsnConvert.parse(extension.extnValue.buffer, CRLReason).reason;
    } else if (extension.extnID === id_ce_invalidityDate) {
      invalidity = AsnConvert.parse(
        extension.extnValue.buffer,
        InvalidityDate,
      ).value;
    }
  }
  const reason = revocation_reason(code);
  // A hold is a suspension the CA can lift: not a revocation.
  if (reason === "certificateHold") return UNKNOWN;
  // The invalidity date is when the key was compromised. For any other
  // reason, the revocation date is when the CA acted.
  const date =
    reason === "keyCompromise" && invalidity !== undefined
      ? invalidity
      : entry.revocationDate.getTime();
  return { status: "revoked", reason, date: date.toISOString() };
}

// The serial number as it is encoded in the certificate, the same bytes as in
// the CRL entry.
function serial_of(cert: x509.X509Certificate) {
  const { tbsCertificate } = AsnConvert.parse(cert.rawData, Certificate);
  return new Uint8Array(tbsCertificate.serialNumber);
}

async function get_cached(cache: Cache, key: string) {
  const value = await cache.get(key);
  if (value === undefined) return;

  try {
    // Stored by an older version or altered: check every field.
    const cached = JSON.parse(value) as Partial<Record<string, unknown>>;
    if (typeof cached.expires !== "number" || cached.expires <= Date.now()) {
      return;
    }
    if (cached.status === "good" || cached.status === "unknown") {
      return { status: cached.status } satisfies RevocationStatus;
    }
    if (
      cached.status === "revoked" &&
      typeof cached.date === "string" &&
      is_revocation_reason(cached.reason)
    ) {
      return {
        status: "revoked",
        reason: cached.reason,
        date: cached.date,
      } satisfies RevocationStatus;
    }
    return;
  } catch {
    return;
  }
}

interface Memo<T> {
  promise: Promise<T | undefined>;
  // Bytes held once loaded.
  size: number;
}

// Shares one load per key. Once a value is loaded, the oldest others are
// dropped until all fit in `budget` bytes.
function memoize<T>(
  map: Map<string, Memo<T>>,
  key: string,
  load: () => Promise<T | undefined>,
  size: (value: T) => number,
  budget: number,
) {
  const memo = map.get(key);
  if (memo !== undefined) return memo.promise;

  const created: Memo<T> = {
    size: 0,
    promise: load().then((value) => {
      if (map.get(key) !== created) return value;
      // Don't keep failures: the next check retries.
      if (value === undefined) {
        map.delete(key);
        return value;
      }
      created.size = size(value);
      let total = 0;
      for (const { size } of map.values()) total += size;
      for (const [other, { size }] of map) {
        if (total <= budget) break;
        if (other === key) continue;
        map.delete(other);
        total -= size;
      }
      return value;
    }),
  };
  map.set(key, created);
  return created.promise;
}

// Full-name URLs of the distribution points that cover every revocation
// reason and are issued by the certificate issuer itself.
function get_crl_urls(cert: x509.X509Certificate) {
  const extension = cert.getExtension(x509.CRLDistributionPointsExtension);
  if (extension === null) return [];

  return extension.distributionPoints
    .filter((point) => point.reasons === undefined)
    .filter((point) => point.cRLIssuer === undefined)
    .flatMap((point) =>
      point.distributionPoint === undefined
        ? []
        : get_full_name_urls(point.distributionPoint),
    )
    .filter(is_http_url);
}

function get_issuer_url(cert: x509.X509Certificate) {
  const extension = cert.getExtension(x509.AuthorityInfoAccessExtension);
  if (extension === null) return;

  for (const name of extension.caIssuers) {
    if (name.type === "url" && is_http_url(name.value)) return name.value;
  }
}

function is_http_url(url: string) {
  return url.startsWith("http://") || url.startsWith("https://");
}
