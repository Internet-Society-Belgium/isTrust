import * as core from "@istrust/core";

const pending = new Map<string, Promise<boolean>>();

// Shares one whois-proxy lookup per name while it is running, so the owner
// rows and the country check don't fetch the proxy list twice in parallel.
export function is_whois_proxy_deduped(name: string, cache: core.Cache) {
  let check = pending.get(name);
  if (check === undefined) {
    check = core.is_whois_proxy(name, cache).finally(() => {
      pending.delete(name);
    });
    pending.set(name, check);
  }
  return check;
}

// Codes of the countries a proxy service gives: every whois owner (the
// organizations, or the individuals when there is none) is a proxy, and no
// certificate gives the same country. A failed lookup counts as no proxy.
export async function proxy_country_codes(
  whois: core.WHOISData,
  certificateCountries: core.Finding<string>[] | undefined,
  cache: core.Cache,
) {
  const owners =
    whois.organizations.length > 0 ? whois.organizations : whois.individuals;
  if (owners.length === 0) return [];

  const results = await Promise.all(
    owners.map((owner) =>
      is_whois_proxy_deduped(owner.value, cache).catch(() => false),
    ),
  );
  if (!results.every((result) => result)) return [];

  const certified = new Set(certificateCountries?.map((c) => c.value));
  return whois.countries
    .map((country) => country.value)
    .filter((code) => !certified.has(code));
}
