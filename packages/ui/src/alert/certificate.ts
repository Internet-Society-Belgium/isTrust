import type * as lookup from "@istrust/lookup";

export type CertificateBanner =
  "legitimacy-organization" | "identity-organization" | "identity-individual";

// The strictest owner verification a certificate authority gave this finding.
function ca_verification(finding: lookup.OwnerFinding<string>) {
  const levels = finding.sources
    .filter((source) => source.verifier === "ca")
    .map((source) => source.verification);
  if (levels.includes("legitimacy")) return "legitimacy";
  if (levels.includes("identity")) return "identity";
}

// One banner per verification level and owner field, each with the findings a
// CA verified at that level. Banners without findings are left out.
export function certificateBanners(
  organizations: lookup.OwnerFinding<string>[] = [],
  individuals: lookup.OwnerFinding<string>[] = [],
) {
  const banners: {
    banner: CertificateBanner;
    findings: lookup.OwnerFinding<string>[];
  }[] = [
    {
      banner: "legitimacy-organization",
      findings: organizations.filter(
        (finding) => ca_verification(finding) === "legitimacy",
      ),
    },
    {
      banner: "identity-organization",
      findings: organizations.filter(
        (finding) => ca_verification(finding) === "identity",
      ),
    },
    {
      // A CA verifies an individual's identity, never their legitimacy.
      banner: "identity-individual",
      findings: individuals.filter(
        (finding) => ca_verification(finding) !== undefined,
      ),
    },
  ];
  return banners.filter(({ findings }) => findings.length > 0);
}
