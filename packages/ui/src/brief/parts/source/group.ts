import type * as lookup from "@istrust/lookup";

const name = (source: lookup.Source) => source.organization.toLowerCase();

// Lookup keeps a source apart per day it issued: shown, it is one row with every link.
function merged<S extends lookup.Source>(sources: S[]): S[] {
  const by_name = new Map<string, S>();
  for (const source of sources) {
    const seen = by_name.get(name(source));
    if (seen === undefined) {
      by_name.set(name(source), { ...source, links: [...source.links] });
      continue;
    }
    if (seen.country === undefined && source.country !== undefined)
      seen.country = source.country;
    for (const link of source.links)
      if (!seen.links.some((other) => other.href === link.href))
        seen.links.push(link);
  }
  return [...by_name.values()];
}

// A source both verified and not shows once, as verified, with the links of both.
export function split_sources<S extends lookup.Source>(
  sources: S[],
  verified?: (source: S) => boolean,
) {
  const accepted = sources.filter((source) => verified?.(source) === true);
  const names = new Set(accepted.map(name));
  const same_organization: S[] = [];
  const others: S[] = [];
  for (const source of sources)
    if (!accepted.includes(source))
      (names.has(name(source)) ? same_organization : others).push(source);
  return {
    verified: merged([...accepted, ...same_organization]),
    others: merged(others),
  };
}

export function link_label(link: string) {
  const url = new URL(link);
  return (url.hostname.replace(/^www\./, "") + url.pathname).replace(/\/$/, "");
}

// A new kind doesn't compile without its place.
const ORDER: Record<lookup.LinkKind, number> = {
  record: 0,
  data: 1,
  service: 2,
  website: 3,
};

export function by_kind(links: lookup.Link[]) {
  return [...links].sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
}
