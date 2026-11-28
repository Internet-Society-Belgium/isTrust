import { AsnConvert } from "@peculiar/asn1-schema";
import {
  Certificate,
  CRLReason,
  DistributionPointName,
  id_ce_cRLReasons,
  id_ce_invalidityDate,
  id_ce_issuingDistributionPoint,
  InvalidityDate,
  IssuingDistributionPoint,
  RevokedCertificate,
} from "@peculiar/asn1-x509";
import * as x509 from "@peculiar/x509";
import { InformationCache } from "../../type";
import { bytes_equal, Crl, find_entry, parse_crl, verify_crl } from "./crl";
import { fetch_parsed } from "./fetch";
import { RevocationOptions, RevocationStatus } from "./type";

export type { RevocationStatus } from "./type";

const CACHE_PREFIX = "certificate_revocation_";
const MAX_CACHE_DURATION = 24 * 60 * 60 * 1000;
// Unknown is retried after an hour: the failure may be transient, but a CRL
// can be 10 MB, too large to fetch again on every check.
const UNKNOWN_CACHE_DURATION = 60 * 60 * 1000;

// CRL extensions this check understands. A CRL with any other critical
// extension must not be used (RFC 5280, section 5.2).
const KNOWN_CRL_EXTENSIONS = [
  id_ce_issuingDistributionPoint,
  "2.5.29.20", // CRL number
  "2.5.29.35", // Authority key identifier
];

// Fetched CRLs and issuer certificates are only kept in memory for the
// session: CRLs are too large for the InformationCache (localStorage). A CRL
// can take 32 MB, so only the most recent ones are kept.
const MAX_CRLS = 4;
const crls = new Map<string, Promise<Crl | undefined>>();
const issuers = new Map<string, Promise<x509.X509Certificate[] | undefined>>();

const UNKNOWN: RevocationStatus = { status: "unknown" };

// Checks a certificate against the CRL of its issuer. OCSP is not supported:
// a certificate without a CRL distribution point is "unknown".
export async function check_revocation(
  cert: x509.X509Certificate,
  cache: InformationCache,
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
      memoize(issuers, issuerUrl, () =>
        fetch_parsed(issuerUrl, options, parse_issuers),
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
    const result =
      entry === undefined ? { status: "good" as const } : revoked(entry);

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
      MAX_CRLS,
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
  const result: RevocationStatus = {
    status: "revoked",
    date: entry.revocationDate.getTime().toISOString(),
  };
  for (const extension of entry.crlEntryExtensions ?? []) {
    if (extension.extnID === id_ce_cRLReasons) {
      result.reason = AsnConvert.parse(
        extension.extnValue.buffer,
        CRLReason,
      ).reason;
    } else if (extension.extnID === id_ce_invalidityDate) {
      // The date the key was compromised, when the CA knows it.
      result.date = AsnConvert.parse(
        extension.extnValue.buffer,
        InvalidityDate,
      ).value.toISOString();
    }
  }
  return result;
}

// The serial number as it is encoded in the certificate, the same bytes as in
// the CRL entry.
function serial_of(cert: x509.X509Certificate) {
  const { tbsCertificate } = AsnConvert.parse(cert.rawData, Certificate);
  return new Uint8Array(tbsCertificate.serialNumber);
}

async function get_cached(cache: InformationCache, key: string) {
  const value = await cache.get(key);
  if (value === undefined) return;

  try {
    const cached = JSON.parse(value) as RevocationStatus & { expires: number };
    if (typeof cached.expires !== "number" || cached.expires <= Date.now()) {
      return;
    }
    if (!["good", "revoked", "unknown"].includes(cached.status)) return;

    const result: RevocationStatus = { status: cached.status };
    if (cached.reason !== undefined) result.reason = cached.reason;
    if (cached.date !== undefined) result.date = cached.date;
    return result;
  } catch {
    return;
  }
}

// Shares one load per key. With a limit, the oldest entries are dropped.
function memoize<T>(
  map: Map<string, Promise<T | undefined>>,
  key: string,
  load: () => Promise<T | undefined>,
  limit = Infinity,
) {
  let promise = map.get(key);
  if (promise === undefined) {
    promise = load().then((value) => {
      // Don't keep failures: the next check retries.
      if (value === undefined) map.delete(key);
      return value;
    });
    map.set(key, promise);
    for (const oldest of map.keys()) {
      if (map.size <= limit) break;
      map.delete(oldest);
    }
  }
  return promise;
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

// A PKCS#7 bundle can hold several certificates with the same subject
// (cross-signed): use the one that signed the leaf.
async function find_issuer(
  candidates: x509.X509Certificate[],
  cert: x509.X509Certificate,
) {
  for (const candidate of candidates) {
    if (await is_issuer_of(candidate, cert)) return candidate;
  }
}

async function is_issuer_of(
  issuer: x509.X509Certificate,
  cert: x509.X509Certificate,
) {
  if (!same_name(issuer.subjectName, cert.issuerName)) return false;

  return await cert.verify({
    publicKey: issuer.publicKey,
    signatureOnly: true,
  });
}

async function is_valid_crl(
  crl: Crl,
  issuer: x509.X509Certificate,
  cert: x509.X509Certificate,
  crlUrls: string[],
) {
  if (!same_name(new x509.Name(crl.issuer.slice()), cert.issuerName)) {
    return false;
  }

  for (const extension of crl.extensions) {
    if (
      extension.critical &&
      !KNOWN_CRL_EXTENSIONS.includes(extension.extnID)
    ) {
      return false;
    }
  }

  const idpExtension = crl.extensions.find(
    (extension) => extension.extnID === id_ce_issuingDistributionPoint,
  );
  if (idpExtension !== undefined) {
    const idp = AsnConvert.parse(
      idpExtension.extnValue.buffer,
      IssuingDistributionPoint,
    );
    if (!is_matching_idp(idp, crlUrls)) return false;
  }

  return await verify_crl(crl, issuer);
}

// A sharded CRL only covers the certificates that point to its own URL. An
// IDP without a distribution point covers every certificate of the CA.
function is_matching_idp(idp: IssuingDistributionPoint, crlUrls: string[]) {
  if (idp.onlyContainsCACerts || idp.onlyContainsAttributeCerts) return false;
  if (idp.indirectCRL) return false;
  if (idp.onlySomeReasons !== undefined) return false;

  if (idp.distributionPoint === undefined) return true;

  const urls = crlUrls.map(normalize_url);
  return get_full_name_urls(idp.distributionPoint).some((idpUrl) =>
    urls.includes(normalize_url(idpUrl)),
  );
}

// Scheme and host are case-insensitive, and a default port is optional.
function normalize_url(url: string) {
  try {
    return new URL(url).href;
  } catch {
    return url;
  }
}

function get_full_name_urls(name: DistributionPointName) {
  const urls: string[] = [];
  for (const generalName of name.fullName ?? []) {
    if (generalName.uniformResourceIdentifier !== undefined) {
      urls.push(generalName.uniformResourceIdentifier);
    }
  }
  return urls;
}

function same_name(a: x509.Name, b: x509.Name) {
  return bytes_equal(
    new Uint8Array(a.toArrayBuffer()),
    new Uint8Array(b.toArrayBuffer()),
  );
}
