import tls from "node:tls";
import * as x509 from "@peculiar/x509";
import { describe, expect, test } from "vitest";
import { check_revocation } from ".";
import { memory_cache } from "../../../vitest.cache";

// Real CAs, real CRLs: a current certificate must not be revoked. Fails when
// the CRL cannot be fetched or parsed: check the response first.
// letsencrypt.org: small CRL (~150 KB). paypal.com: DigiCert, ~10 MB CRL over
// http:// only. sectigo.com: Sectigo OV, ~4 MB CRL.
describe("check_revocation (live)", () => {
  test.each(["letsencrypt.org", "paypal.com", "sectigo.com"])(
    "current %s certificate is good",
    async (domain) => {
      const res = await fetch(
        `https://api.certspotter.com/v1/issuances?domain=${domain}&expand=cert_der`,
      );
      expect(res.ok).toBe(true);

      const issuances = (await res.json()) as {
        not_after: string;
        not_before: string;
        revoked: boolean;
        cert_der: string;
      }[];

      const now = Date.now();
      const candidate = issuances.findLast((issuance) => {
        if (issuance.revoked) return false;
        if (now < Date.parse(issuance.not_before)) return false;
        if (now > Date.parse(issuance.not_after)) return false;
        const cert = new x509.X509Certificate(issuance.cert_der);
        return cert.getExtension(x509.CRLDistributionPointsExtension) !== null;
      });
      expect(candidate).toBeDefined();

      const cert = new x509.X509Certificate(candidate?.cert_der ?? "");

      expect(await check_revocation(cert, memory_cache())).toStrictEqual({
        status: "good",
      });
    },
    60_000,
  );
});

// The certificate a server presents, read over TLS: no Certspotter rate limit.
function served_certificate(host: string) {
  return new Promise<x509.X509Certificate>((resolve, reject) => {
    const socket = tls.connect({ host, port: 443, servername: host }, () => {
      resolve(new x509.X509Certificate(socket.getPeerCertificate().raw));
      socket.end();
    });
    socket.on("error", reject);
  });
}

// CRLs signed with ECDSA: Google Trust Services WE1/WE2 (P-256), Let's
// Encrypt YE2 (P-384). Fails if a site moves to an RSA CA: check the issuer.
describe("check_revocation (live, ECDSA)", () => {
  test.each(["google.com", "cloudflare.com", "letsencrypt.org"])(
    "current %s certificate is good",
    async (host) => {
      const cert = await served_certificate(host);
      expect(cert.signatureAlgorithm.name).toBe("ECDSA");
      expect(await check_revocation(cert, memory_cache())).toStrictEqual({
        status: "good",
      });
    },
    60_000,
  );
});
