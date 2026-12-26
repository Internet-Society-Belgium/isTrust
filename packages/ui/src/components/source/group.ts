import type * as lookup from "@istrust/lookup";

// The sources that `verified` accepts, and the others. Without `verified`,
// every source is another.
export function split_sources<S extends lookup.Source>(
  sources: S[],
  // eslint-disable-next-line no-unused-vars
  verified?: (source: S) => boolean,
) {
  const accepted = sources.filter((source) => verified?.(source) === true);
  const others = sources.filter((source) => !accepted.includes(source));
  return { verified: accepted, others };
}

// A link as its address, short: no scheme, no "www.", no trailing slash.
export function link_label(link: string) {
  const url = new URL(link);
  return (url.hostname.replace(/^www\./, "") + url.pathname).replace(/\/$/, "");
}

// Each kind of link's place, most telling first: a source's links show in
// this order. A new kind doesn't compile without its place.
const ORDER: Record<lookup.LinkKind, number> = {
  record: 0,
  data: 1,
  service: 2,
  website: 3,
};

// A source's links, most telling kind first; the same kind keeps its order.
export function by_kind(links: lookup.Link[]) {
  return [...links].sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
}
