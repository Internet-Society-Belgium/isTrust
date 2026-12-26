import type * as lookup from "@istrust/lookup";

// A domain name as the header shows it: the subdomain, muted, before the
// effective domain. `absolute` ends with `effective`; anything else has no
// subdomain to show.
export function split_domain(names: lookup.DomainNames) {
  const { absolute, effective } = names;
  const subdomain = absolute.endsWith(effective)
    ? absolute.slice(0, absolute.length - effective.length)
    : "";
  return { subdomain, effective };
}
