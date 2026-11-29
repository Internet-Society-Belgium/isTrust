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

// Every whois owner name (the organizations, or the individuals when there is
// no organization) is a proxy service. One owner that isn't a proxy is enough
// to rule it out. A failed lookup counts as no proxy, so it never hides a row.
export async function is_proxy_owner(
  whois: Pick<core.WHOISData, "organizations" | "individuals">,
  cache: core.Cache,
) {
  const owners =
    whois.organizations.length > 0 ? whois.organizations : whois.individuals;
  if (owners.length === 0) return false;
  try {
    const results = await Promise.all(
      owners.map((owner) => is_whois_proxy_deduped(owner.value, cache)),
    );
    return results.every((result) => result);
  } catch {
    return false;
  }
}
