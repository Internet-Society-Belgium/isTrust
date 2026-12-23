// What a link leads to, most telling first: this domain's entry in the
// source's data, the list or database behind the finding, the service the
// check used, the organization's home page.
export type LinkKind = "record" | "data" | "service" | "website";

// Where a finding comes from, and how far that source verified it.
export interface SourceItem {
  organization: string;
  country?: string;
  links: { href: string; kind: LinkKind }[];
  verification?: "identity" | "legitimacy";
}

// The sources that `verified` accepts, and the others. Without `verified`,
// every source is another.
export function split_sources<S extends SourceItem>(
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
