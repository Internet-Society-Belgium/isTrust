import * as common from "@istrust/common";

const pending = new Map<string, Promise<boolean>>();

// Shares one whois-proxy lookup per name while it is running, so the owner
// rows and the country check don't fetch the proxy list twice in parallel.
export function is_whois_proxy_deduped(name: string, cache: common.Cache) {
  let check = pending.get(name);
  if (check === undefined) {
    check = common.is_whois_proxy(name, cache).finally(() => {
      pending.delete(name);
    });
    pending.set(name, check);
  }
  return check;
}

// The whois owner (organization, or name when there is none) is a proxy
// service. A failed lookup counts as no proxy, so it never hides a row.
export async function is_proxy_owner(
  whois: Pick<common.WHOISData, "organizations" | "individuals">,
  cache: common.Cache,
) {
  const owners =
    whois.organizations.length > 0 ? whois.organizations : whois.individuals;
  try {
    const results = await Promise.all(
      owners.map((owner) => is_whois_proxy_deduped(owner.value, cache)),
    );
    return results.some((result) => result);
  } catch {
    return false;
  }
}
