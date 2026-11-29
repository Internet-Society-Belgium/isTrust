export interface Source {
  organization: string;
  country?: string;
  links: string[];
}

export interface Finding<T, M = unknown> {
  value: T;
  sources: Source[];
  verified?: boolean;
  // Extra facts about the value, such as a country's Country role (CONTEXT.md).
  meta?: M[];
}

export function merge_findings<T, M>(
  array1: Finding<T, M>[] | undefined,
  array2: Finding<T, M>[] | undefined,
) {
  if (array1 === undefined && array2 === undefined) return;

  let findings = [...(array1 || [])];
  for (const a2 of array2 || []) {
    findings = improve_findings(findings, a2);
  }

  return findings;
}

export function improve_findings<T, M>(
  findings: Finding<T, M>[],
  // NoInfer: take M from the list, so a literal like meta: ["office"] stays a
  // CountryRole instead of widening to string.
  finding: NoInfer<Finding<T, M>>,
) {
  let match: Finding<T, M> | undefined;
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

  // shortcut: Set compares by identity, enough for string meta; compare contents if meta becomes objects.
  if (finding.meta !== undefined) {
    match.meta = [...new Set([...(match.meta ?? []), ...finding.meta])];
  }

  if (match.verified === true && finding.verified === false) {
    return findings;
  }

  if (match.verified === false && finding.verified === true) {
    match.verified = true;
    match.sources = finding.sources;
    return findings;
  }

  for (const source of finding.sources) {
    const improvedSources = improve_sources(match.sources, source);
    if (improvedSources.length > 0) {
      match.sources = improvedSources;
    }
  }

  return findings;
}

function improve_sources(sources: Source[], source: Source) {
  let match: Source | undefined;
  for (const existing of sources) {
    if (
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

function normalize(value: unknown) {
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
