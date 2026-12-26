import type * as lookup from "@istrust/lookup";

export function split_sources<S extends lookup.Source>(
  sources: S[],
  // eslint-disable-next-line no-unused-vars
  verified?: (source: S) => boolean,
) {
  const accepted = sources.filter((source) => verified?.(source) === true);
  const others = sources.filter((source) => !accepted.includes(source));
  return { verified: accepted, others };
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
