export interface Source {
  organization: string;
  country?: string;
  links: string[];
}

// How strictly a source verified a claim about the owner: `identity` (who the
// owner is) or `legitimacy` (that the owner legally exists and operates).
export type OwnerVerification = "identity" | "legitimacy";

// Who verified it: a certificate authority or a domain registry.
export type OwnerVerifier = "ca" | "registry";

export type LabelId = "privacy" | "proxy";

// A source of a claim about the owner. Without `verification` and `verifier`,
// the source only passed on what the owner declared. `issued` is when the
// verification was given (a certificate's issue date), as an ISO date.
export interface OwnerSource extends Source {
  verification?: OwnerVerification;
  verifier?: OwnerVerifier;
  issued?: string;
}

export interface Label {
  id: LabelId;
  source: Source;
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

  // Clone: improve_findings updates findings in place, and the inputs belong
  // to the caller (the UI merges the same check results more than once).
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
    if (normalize(existing.value) === normalize(finding.value)) {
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
    if (
      !labels.some(
        (existing) =>
          existing.id === label.id &&
          normalize(existing.source.organization) ===
            normalize(label.source.organization),
      )
    ) {
      labels.push(label);
    }
  }

  return findings;
}

const VERIFICATION_RANK = { identity: 1, legitimacy: 2 };

// 0 for a declared source, higher for a stricter verification.
export function verification_rank(source: {
  verification?: OwnerVerification;
}) {
  return source.verification ? VERIFICATION_RANK[source.verification] : 0;
}

// Certificates of the same CA issued on different days stay apart: the rules
// judge each one by its date, and merging an older, stricter verification with
// a newer date would pass a previous registrant's verification as current.
const issued = (source: Source) => (source as OwnerSource).issued;

function improve_sources<S extends Source>(sources: S[], source: S) {
  let match: S | undefined;
  for (const existing of sources) {
    if (
      issued(existing) === issued(source) &&
      normalize(existing.organization) === normalize(source.organization) &&
      (existing.country === undefined ||
        source.country === undefined ||
        normalize(existing.country) === normalize(source.country))
    ) {
      match = existing;
      break;
    }
  }

  if (match === undefined) {
    sources.push(source);
    return sources;
  }

  // Keep the strictest verification of the same source.
  const ownerMatch: OwnerSource = match;
  const ownerSource: OwnerSource = source;
  if (verification_rank(ownerSource) > verification_rank(ownerMatch)) {
    ownerMatch.verification = ownerSource.verification;
    ownerMatch.verifier = ownerSource.verifier;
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

export function improve_links(links: string[], link: string) {
  let match: string | undefined;
  for (const l of links) {
    try {
      const lUrl = new URL(l);
      const linkUrl = new URL(link);

      if (
        lUrl.hostname === linkUrl.hostname &&
        lUrl.pathname === linkUrl.pathname
      ) {
        match = l;
        break;
      }
    } catch {
      if (l === link) {
        match = l;
        break;
      }
    }
  }

  if (match === undefined) {
    links.push(link);
  }

  return links;
}

// The form two values are compared in: same letters, case and accents ignored.
export function normalize(value: unknown) {
  if (typeof value === "string") {
    return value
      .normalize("NFKD")
      .replaceAll(/[^\w\d\s]/g, "")
      .trim()
      .toLowerCase();
  }

  return value;
}

export interface Cache {
  set(key: string, value: string): Promise<void>;
  get(key: string): Promise<string | undefined>;
  clear(prefix: string): Promise<void>;
}
