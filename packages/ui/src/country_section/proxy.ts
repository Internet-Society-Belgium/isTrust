import * as common from "@istrust/common";
import { createResource, Resource } from "solid-js";
import { is_whois_proxy_deduped } from "../whois_proxy";

type CountryFinding = common.Finding<string, common.CountryRole>;

// True for a country that whois gives while the whois owner (organization,
// or name when there is none) is a proxy service. Read inside the row's
// Suspense, so the row waits for the lookup instead of re-sorting after it.
export function create_is_whois_proxy_country(
  whois: Resource<common.WHOISData | undefined>,
  cache: common.Cache,
) {
  const ready = () => (whois.state === "ready" ? whois() : undefined);

  const [ownerIsProxy] = createResource(ready, async (data) => {
    const owners =
      data.organizations.length > 0 ? data.organizations : data.individuals;
    try {
      const results = await Promise.all(
        owners.map((owner) => is_whois_proxy_deduped(owner.value, cache)),
      );
      return results.some((result) => result);
    } catch {
      // A failed lookup must not hide the country row: treat it as no proxy.
      return false;
    }
  });

  return (country: CountryFinding) =>
    ownerIsProxy() === true &&
    ready()?.countries.some((c) => c.value === country.value) === true;
}

// Display order, first to last.
const ORDER = ["verified", "unverified", "proxy"] as const;

// Stable: verified first, then unverified, then the proxy's.
export function sort_countries(
  countries: CountryFinding[] | undefined,
  // eslint-disable-next-line no-unused-vars
  isProxy: (country: CountryFinding) => boolean,
) {
  if (countries === undefined) return;

  const group = (country: CountryFinding) => {
    if (isProxy(country)) return "proxy";
    if (country.verified === true) return "verified";
    return "unverified";
  };
  const rank = (country: CountryFinding) => ORDER.indexOf(group(country));

  return [...countries].sort((a, b) => rank(a) - rank(b));
}
