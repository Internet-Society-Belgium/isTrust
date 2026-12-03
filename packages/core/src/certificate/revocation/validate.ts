import { AsnConvert } from "@peculiar/asn1-schema";
import {
  DistributionPointName,
  id_ce_issuingDistributionPoint,
  IssuingDistributionPoint,
} from "@peculiar/asn1-x509";
import * as x509 from "@peculiar/x509";
import { bytes_equal, Crl, verify_crl } from "./crl";

// The RFC 5280 checks: which issuer signed the certificate, and whether a CRL
// is the one to use for it.

// CRL extensions this module understands. A CRL with any other critical
// extension must not be used (RFC 5280, section 5.2).
const KNOWN_CRL_EXTENSIONS = [
  id_ce_issuingDistributionPoint,
  "2.5.29.20", // CRL number
  "2.5.29.35", // Authority key identifier
];

// A PKCS#7 bundle can hold several certificates with the same subject
// (cross-signed): use the one that signed the leaf.
export async function find_issuer(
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

export async function is_valid_crl(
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

export function get_full_name_urls(name: DistributionPointName) {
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
