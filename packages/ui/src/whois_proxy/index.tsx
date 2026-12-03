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

export { proxy_country_codes } from "./country";
