// Where a finding comes from, and how far that source verified it.
export interface SourceItem {
  organization: string;
  country?: string;
  links: string[];
  verification?: "identity" | "legitimacy";
}

// On a claim about the owner, the sources that verified it, and the others;
// elsewhere, every source is another. Only a certificate authority sets
// `verification`.
export function split_sources(sources: SourceItem[], owner: boolean) {
  const verified = owner
    ? sources.filter((source) => source.verification !== undefined)
    : [];
  const others = sources.filter((source) => !verified.includes(source));
  return { verified, others };
}

// A link as its address, short: no scheme, no "www.", no trailing slash.
export function link_label(link: string) {
  const url = new URL(link);
  return (url.hostname.replace(/^www\./, "") + url.pathname).replace(/\/$/, "");
}
