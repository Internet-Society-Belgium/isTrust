import * as common from "@istrust/common";

const pending = new Map<string, Promise<boolean>>();

// Shares one whois-proxy lookup per name while it is running, so the owner
// rows and the country check don't fetch the proxy list twice in parallel.
export function check_whois_proxy(
  name: string,
  cache: common.InformationCache,
) {
  let check = pending.get(name);
  if (check === undefined) {
    check = common.is_whois_proxy(name, cache).finally(() => {
      pending.delete(name);
    });
    pending.set(name, check);
  }
  return check;
}
