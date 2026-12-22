// @peculiar/x509 resolves its parts with tsyringe, which needs this polyfill
// loaded first.
import "reflect-metadata";
import * as x509 from "@peculiar/x509";

// A certificate a CA issued to verify an organization, for a state the
// recorded scenario lacks: its certificate is only domain-validated. The CA is
// made up too, so the certificate is not self-signed.

const ALGORITHM = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
// https://cabforum.org/resources/object-registry/
const ORGANIZATION_VALIDATION = "2.23.140.1.2.2";

const keys = () =>
  crypto.subtle.generateKey(ALGORITHM, false, ["sign", "verify"]);

/** The certificate, as Certspotter gives it: DER, in base64. */
export async function organization_certificate(options: {
  domain: string;
  organization: string;
  not_before: Date;
  not_after: Date;
}): Promise<string> {
  const ca = await keys();
  const holder = await keys();
  const cert = await x509.X509CertificateGenerator.create({
    serialNumber: "01",
    issuer: "CN=E2E Test CA, O=E2E Test CA",
    subject: `CN=${options.domain}, O=${options.organization}`,
    notBefore: options.not_before,
    notAfter: options.not_after,
    signingKey: ca.privateKey,
    publicKey: holder.publicKey,
    signingAlgorithm: ALGORITHM,
    extensions: [
      new x509.ExtendedKeyUsageExtension([x509.ExtendedKeyUsage.serverAuth]),
      new x509.SubjectAlternativeNameExtension([
        { type: "dns", value: options.domain },
      ]),
      new x509.CertificatePolicyExtension([ORGANIZATION_VALIDATION]),
    ],
  });
  return Buffer.from(cert.rawData).toString("base64");
}
