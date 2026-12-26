import type * as lookup from "@istrust/lookup";

export function split_domain(names: lookup.DomainNames) {
  const { absolute, effective } = names;
  const subdomain = absolute.endsWith(effective)
    ? absolute.slice(0, absolute.length - effective.length)
    : "";
  return { subdomain, effective };
}
