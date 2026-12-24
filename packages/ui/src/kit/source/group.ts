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

// The kinds of link, most telling first: a source's links show in this order.
export const LINK_KINDS: lookup.LinkKind[] = [
  "record",
  "data",
  "service",
  "website",
];

// A source's links, most telling kind first; the same kind keeps its order.
export function by_kind(links: lookup.Link[]) {
  return [...links].sort(
    (a, b) => LINK_KINDS.indexOf(a.kind) - LINK_KINDS.indexOf(b.kind),
  );
}
