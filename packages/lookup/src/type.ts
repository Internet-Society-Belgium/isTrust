export type LinkKind = "record" | "data" | "service" | "website";

export interface DomainNames {
  absolute: string;
  effective: string;
}

export interface Link {
  href: string;
  kind: LinkKind;
}

export interface Source {
  organization: string;
  country?: string;
  links: Link[];
}

export type OwnerVerification = "identity" | "legitimacy";

export type LabelId = "privacy" | "proxy";

// Without `verification`, the source passed on what the owner declared.
export interface OwnerSource extends Source {
  verification?: OwnerVerification;
  issued?: string;
}

export interface Label {
  id: LabelId;
}

export interface Finding<T, S extends Source = Source> {
  value: T;
  sources: S[];
  labels?: Label[];
}

export type OwnerFinding<T> = Finding<T, OwnerSource>;

export function merge_findings<T, S extends Source>(
  array1: Finding<T, S>[] | undefined,
  array2: Finding<T, S>[] | undefined,
) {
  if (array1 === undefined && array2 === undefined) return;

  // Clone: improve_findings mutates, and the inputs are the caller's.
  let findings = structuredClone(array1 || []);
  for (const a2 of structuredClone(array2 || [])) {
    findings = improve_findings(findings, a2);
  }

  return findings;
}

export function improve_findings<T, S extends Source>(
  findings: Finding<T, S>[],
  finding: Finding<T, S>,
) {
  let match: Finding<T, S> | undefined;
  for (const existing of findings) {
    if (same(existing.value, finding.value)) {
      match = existing;
      break;
    }
  }

  if (match === undefined) {
    findings.push(finding);
    return findings;
  }

  for (const source of finding.sources) {
    const improvedSources = improve_sources(match.sources, source);
    if (improvedSources.length > 0) {
      match.sources = improvedSources;
    }
  }

  for (const label of finding.labels ?? []) {
    const labels = (match.labels ??= []);
    if (!labels.some((existing) => existing.id === label.id)) {
      labels.push(label);
    }
  }

  return findings;
}

const VERIFICATION_RANK = { identity: 1, legitimacy: 2 };

export function verification_rank(source: {
  verification?: OwnerVerification;
}) {
  return source.verification ? VERIFICATION_RANK[source.verification] : 0;
}

// Same CA on different days stays apart: a merge would pass an older
// verification as current.
const issued = (source: Source) => (source as OwnerSource).issued;

function improve_sources<S extends Source>(sources: S[], source: S) {
  let match: S | undefined;
  for (const existing of sources) {
    if (
      issued(existing) === issued(source) &&
      same(existing.organization, source.organization) &&
      (existing.country === undefined ||
        source.country === undefined ||
        same(existing.country, source.country))
    ) {
      match = existing;
      break;
    }
  }

  if (match === undefined) {
    sources.push(source);
    return sources;
  }

  const ownerMatch: OwnerSource = match;
  const ownerSource: OwnerSource = source;
  if (verification_rank(ownerSource) > verification_rank(ownerMatch)) {
    ownerMatch.verification = ownerSource.verification;
  }

  if (match.country === undefined && source.country !== undefined) {
    match.country = source.country;
  }

  for (const link of source.links) {
    const improvedLinks = improve_links(match.links, link);
    if (improvedLinks.length > 0) {
      match.links = improvedLinks;
    }
  }

  return sources;
}

export function improve_links(links: Link[], link: Link) {
  if (!links.some((l) => same_page(l.href, link.href))) {
    links.push(link);
  }

  return links;
}

function same_page(a: string, b: string) {
  try {
    const aUrl = new URL(a);
    const bUrl = new URL(b);
    return (
      aUrl.hostname.replace(/^www\./, "") ===
        bUrl.hostname.replace(/^www\./, "") && aUrl.pathname === bUrl.pathname
    );
  } catch {
    return a === b;
  }
}

export function link_kind(href: string): LinkKind {
  try {
    const url = new URL(href);
    const path = url.pathname.replace(/\/(index\.html?)?$/, "");
    return url.search === "" && /^(\/[a-z]{2}(-[a-z]{2})?)?$/i.test(path)
      ? "website"
      : "service";
  } catch {
    return "service";
  }
}

// A fixed locale: every user merges findings the same way.
const NAMES = new Intl.Collator("en", {
  sensitivity: "base",
  ignorePunctuation: true,
});

export function same(a: unknown, b: unknown) {
  return typeof a === "string" && typeof b === "string"
    ? NAMES.compare(a, b) === 0
    : a === b;
}

export interface Cache {
  set(key: string, value: string): Promise<void>;
  get(key: string): Promise<string | undefined>;
  clear(prefix: string): Promise<void>;
}
