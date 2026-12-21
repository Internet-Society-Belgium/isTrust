// Where a finding comes from, and how far that source verified it.
export interface SourceItem {
  organization: string;
  country?: string;
  links: string[];
  verification?: "identity" | "legitimacy";
  verifier?: "ca";
}

// On a claim about the owner, the sources that verified it, and the others;
// elsewhere, every source is another. Only a certificate authority
// verifies, as in the rules.
export function split_sources(sources: SourceItem[], owner: boolean) {
  const verified = owner
    ? sources.filter((source) => source.verifier === "ca")
    : [];
  const others = sources.filter((source) => !verified.includes(source));
  return { verified, others };
}

// A link as its address, short: no scheme, no "www.", no trailing slash.
export function link_label(link: string) {
  const url = new URL(link);
  return (url.hostname.replace(/^www\./, "") + url.pathname).replace(/\/$/, "");
}
