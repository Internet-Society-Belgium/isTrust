// Where a finding comes from, and how far that source verified it.
export interface SourceItem {
  organization: string;
  country?: string;
  links: string[];
  verification?: "identity" | "legitimacy";
  verifier?: "ca";
}

export interface SourceGroup {
  heading: "Verified by" | "Same in other sources" | "Source" | "Sources";
  verified: boolean;
  sources: SourceItem[];
}

// The popover's groups: on a claim about the owner, the sources that verified
// it first, then the others; elsewhere, all sources in one group. Only a
// certificate authority verifies, as in the rules.
export function group_sources(
  sources: SourceItem[],
  owner: boolean,
): SourceGroup[] {
  const verified = owner
    ? sources.filter((source) => source.verifier === "ca")
    : [];
  const others = sources.filter((source) => !verified.includes(source));

  const groups: SourceGroup[] = [];
  if (verified.length > 0) {
    groups.push({ heading: "Verified by", verified: true, sources: verified });
  }
  if (others.length > 0) {
    groups.push({
      heading:
        verified.length > 0
          ? "Same in other sources"
          : others.length > 1
            ? "Sources"
            : "Source",
      verified: false,
      sources: others,
    });
  }
  return groups;
}

// A link as its address, short: no scheme, no "www.", no trailing slash.
export function link_label(link: string) {
  const url = new URL(link);
  return (url.hostname.replace(/^www\./, "") + url.pathname).replace(/\/$/, "");
}
