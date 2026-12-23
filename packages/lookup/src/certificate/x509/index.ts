import * as x509 from "@peculiar/x509";
import { OwnerVerification } from "../../type";
import * as oid from "./oid";
import { X509Data, X509Issuer } from "./type";

export type X509Certificate = x509.X509Certificate;

export function parse_cert(raw: string) {
  return new x509.X509Certificate(raw);
}

// https://cabforum.org/working-groups/server/baseline-requirements/documents/
// https://cabforum.org/working-groups/server/extended-validation/documents/
export async function get_data(cert: X509Certificate) {
  let verification: OwnerVerification | undefined;

  const certificatePolicyExtension = cert.getExtension(
    x509.CertificatePolicyExtension,
  );
  if (
    certificatePolicyExtension?.policies.includes(oid.EXTENDED_VALIDATION) ===
    true
  ) {
    verification = "legitimacy";
  } else if (
    certificatePolicyExtension?.policies.includes(
      oid.ORGANIZATION_VALIDATION,
    ) === true ||
    certificatePolicyExtension?.policies.includes(oid.INDIVIDUAL_VALIDATION) ===
      true
  ) {
    verification = "identity";
  }

  // The day the certificate became valid: certificates of one CA issued that
  // day are one source.
  const data: X509Data = { issued: cert.notBefore.toISOString().slice(0, 10) };
  if (verification !== undefined) {
    data.verification = verification;
  }

  let issuer: X509Issuer | undefined;

  let organization: string | undefined;

  const issuerOrganization = join_values(
    cert.issuerName.getField(oid.ORGANIZATION),
  );
  if (issuerOrganization !== undefined) {
    organization = issuerOrganization;
  }

  if (organization !== undefined) {
    // The CA's record: this certificate on crt.sh, found by its fingerprint
    // whichever source returned it.
    const fingerprint = Array.from(
      new Uint8Array(await cert.getThumbprint("SHA-256")),
      (byte) => byte.toString(16).padStart(2, "0"),
    ).join("");
    issuer = {
      organization,
      links: [
        { href: `https://crt.sh/?sha256=${fingerprint}`, kind: "record" },
      ],
    };

    const issuerCountry = join_values(cert.issuerName.getField(oid.COUNTRY));
    if (issuerCountry !== undefined) {
      issuer.country = issuerCountry;
    }
  }

  if (issuer !== undefined) {
    data.issuer = issuer;
  }

  const subjectOrganization = join_values(
    cert.subjectName.getField(oid.ORGANIZATION),
  );
  if (subjectOrganization !== undefined) {
    const organizationUnit = join_values(
      cert.subjectName.getField(oid.ORGANIZATION_UNIT),
    );
    if (organizationUnit !== undefined) {
      data.organization = `${subjectOrganization} (${organizationUnit})`;
    } else {
      data.organization = subjectOrganization;
    }
  }

  const subjectCountry = join_values(cert.subjectName.getField(oid.COUNTRY));
  if (subjectCountry !== undefined) {
    data.country = subjectCountry;
  }

  const subjectIncCountry = join_values(
    cert.subjectName.getField(oid.INC_COUNTRY),
  );
  if (subjectIncCountry !== undefined) {
    data.incCountry = subjectIncCountry;
  }

  // IV certificates carry the name as separate givenName and surname fields.
  // Each given name and each surname is kept as its own name.
  const subjectIndividualNames = [
    ...cert.subjectName.getField(oid.GIVEN_NAME),
    ...cert.subjectName.getField(oid.SURNAME),
  ]
    .map((name) => name.trim())
    .filter((name) => name !== "");
  if (subjectIndividualNames.length > 0) {
    data.individualNames = subjectIndividualNames;
  }

  return data;
}

export function join_values(values: string[]) {
  const text = values
    .map((value) => value.trim())
    .filter((value) => value !== "")
    .join(" ");
  if (text === "") return;
  return text;
}

export async function is_valid_cert(cert: X509Certificate, domain: string) {
  if (is_expired(cert)) return false;

  if (await cert.isSelfSigned()) return false;

  if (!is_tls_capable(cert)) return false;

  if (!is_same_domain(cert, domain)) return false;

  return true;
}

function is_expired(cert: X509Certificate) {
  const now = new Date();
  if (now < cert.notBefore || now > cert.notAfter) return true;
  return false;
}

function is_tls_capable(cert: X509Certificate) {
  // https://wiki.mozilla.org/CA/EV_Processing_for_CAs#EV_TLS_Capable
  const extendedKeyUsageExtension = cert.getExtension(
    x509.ExtendedKeyUsageExtension,
  );
  if (
    extendedKeyUsageExtension !== null &&
    extendedKeyUsageExtension.usages.includes(oid.SERVER_AUTHENTICATION)
  ) {
    return true;
  }

  return false;
}

function is_same_domain(cert: X509Certificate, domain: string) {
  const dnsNames = [];

  const commonName = join_values(cert.subjectName.getField(oid.COMMON_NAME));
  if (commonName !== undefined) {
    dnsNames.push(commonName);
  }

  const subjectAlternativeNameExtension = cert.getExtension(
    x509.SubjectAlternativeNameExtension,
  );
  if (subjectAlternativeNameExtension !== null) {
    const altNames = subjectAlternativeNameExtension.names.items;
    const dnsAltNames = altNames
      .filter((altName) => altName.type === "dns")
      .map((generalName) => generalName.value);
    dnsNames.push(...dnsAltNames);
  }

  for (const dnsName of dnsNames) {
    if (dnsName === domain) return true;
    if (dnsName === `*.${domain}`) return true;
  }

  return false;
}
