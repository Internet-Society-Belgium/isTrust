// Where a finding comes from, and how far that source verified it.
export interface SourceItem {
  organization: string;
  country?: string;
  // What each link leads to is its kind, which the list doesn't show yet.
  links: { href: string; kind: string }[];
  verification?: "identity" | "legitimacy";
  // When a CA gave the verification, as an ISO date (YYYY-MM-DD).
  issued?: string;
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
