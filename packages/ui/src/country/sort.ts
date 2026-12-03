import * as core from "@istrust/core";

// Display order, first to last.
const ORDER = ["verified", "unverified", "proxy"] as const;

// Stable: verified first, then unverified, then the proxy's.
export function sort_countries(
  countries: core.Finding<string>[] | undefined,
  proxyCodes: string[],
) {
  if (countries === undefined) return;

  const group = (country: core.Finding<string>) => {
    if (proxyCodes.includes(country.value)) return "proxy";
    if (country.verified === true) return "verified";
    return "unverified";
  };
  const rank = (country: core.Finding<string>) => ORDER.indexOf(group(country));

  return [...countries].sort((a, b) => rank(a) - rank(b));
}
