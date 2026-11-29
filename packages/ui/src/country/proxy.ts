import * as common from "@istrust/common";
import { createResource, Resource } from "solid-js";
import { check_whois_proxy } from "../whois_proxy";

// Country of the proxy: whois gives it and the whois owner (organization, or
// name when there is none) is a proxy service.
export function create_is_proxy_country(
  whois: Resource<common.WHOISData | undefined>,
  cache: common.InformationCache,
) {
  const ready = () => (whois.state === "ready" ? whois() : undefined);

  const [proxyOwner] = createResource(ready, async (data) => {
    const owners =
      data.organizations.length > 0 ? data.organizations : data.individuals;
    const results = await Promise.all(
      owners.map((owner) => check_whois_proxy(owner.value, cache)),
    );
    return results.some((result) => result);
  });

  return (country: common.Information<string, common.CountryRole>) =>
    proxyOwner.state === "ready" &&
    proxyOwner() &&
    ready()?.countries.some((c) => c.value === country.value) === true;
}

// Stable: verified first, then unverified, then the proxy's.
export function sort_countries<M>(
  countries: common.Information<string, M>[] | undefined,
  // eslint-disable-next-line no-unused-vars
  isProxy: (country: common.Information<string, M>) => boolean,
) {
  if (countries === undefined) return;

  const rank = (country: common.Information<string, M>) => {
    if (isProxy(country)) return 2;
    if (country.verified === true) return 0;
    return 1;
  };

  return [...countries].sort((a, b) => rank(a) - rank(b));
}
