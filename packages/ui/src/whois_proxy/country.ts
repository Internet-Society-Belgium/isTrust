import * as core from "@istrust/core";

// Codes of the countries a proxy service gives: every whois owner (the
// organizations, or the individuals when there is none) is a proxy, and no
// certificate gives the same country. A failed lookup counts as no proxy.
export async function proxy_country_codes(
  whois: core.WHOISData,
  certificateCountries: core.Finding<string>[] | undefined,
  // eslint-disable-next-line no-unused-vars
  is_proxy: (name: string) => Promise<boolean>,
) {
  const owners =
    whois.organizations.length > 0 ? whois.organizations : whois.individuals;
  if (owners.length === 0) return [];

  const results = await Promise.all(
    owners.map((owner) => is_proxy(owner.value).catch(() => false)),
  );
  if (!results.every((result) => result)) return [];

  const certified = new Set(certificateCountries?.map((c) => c.value));
  return whois.countries
    .map((country) => country.value)
    .filter((code) => !certified.has(code));
}
