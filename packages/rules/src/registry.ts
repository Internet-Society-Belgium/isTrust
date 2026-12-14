import * as lookup from "@istrust/lookup";
import { Context, defineRule } from "./rule";

const { OWNER, HISTORY } = lookup;
const { whois, blacklist, provider } = lookup.CHECKS;

// The `now` the cases below are written for.
export const CASES_CONTEXT: Context = { now: new Date(2026, 5, 15, 12) };

const CA = { organization: "CA", links: [] };
const REGISTRY = { organization: "Registry", links: [] };

// The strictest owner verification a certificate authority gave this finding.
function ca_verification(finding: lookup.OwnerFinding<string>) {
  const levels = finding.sources
    .filter((source) => source.verifier === "ca")
    .map((source) => source.verification);
  if (levels.includes("legitimacy")) return "legitimacy";
  if (levels.includes("identity")) return "identity";
}

function verified(finding: lookup.OwnerFinding<string>) {
  const level = ca_verification(finding);
  return level === undefined ? false : { level };
}

// A CA verifies an individual's identity, never their legitimacy.
function verified_individual(finding: lookup.OwnerFinding<string>) {
  return ca_verification(finding) === undefined ? false : {};
}

function labelled(id: lookup.LabelId) {
  return (finding: lookup.Finding<unknown>) =>
    finding.labels?.some((label) => label.id === id) === true ? {} : false;
}

function first_visit_today(firstVisit: string | undefined, now: Date) {
  return (
    firstVisit === undefined ||
    new Date(firstVisit).toDateString() === now.toDateString()
  );
}

const owner = (value: string, ...sources: lookup.OwnerSource[]) => ({
  value,
  sources,
});
const finding = <T>(value: T) => ({ value, sources: [REGISTRY] });
const privacy = { id: "privacy" as const, source: REGISTRY };
const proxy = { id: "proxy" as const, source: REGISTRY };

export const RULES = {
  "owner.verified-organization": defineRule({
    reads: OWNER.organization,
    category: "decision",
    test: verified,
    cases: {
      fires: owner("Org", {
        ...CA,
        verification: "legitimacy",
        verifier: "ca",
      }),
      quiet: owner("Org", {
        ...REGISTRY,
        verification: "identity",
        verifier: "registry",
      }),
    },
  }),

  "owner.verified-individual": defineRule({
    reads: OWNER.individual,
    category: "decision",
    test: verified_individual,
    cases: {
      fires: owner("Jane", { ...CA, verification: "identity", verifier: "ca" }),
      quiet: owner("Jane", REGISTRY),
    },
  }),

  "owner.privacy-organization": defineRule({
    reads: OWNER.organization,
    category: "alert",
    test: labelled("privacy"),
    cases: {
      fires: { ...owner("Privacy Ltd", REGISTRY), labels: [privacy] },
      quiet: { ...owner("Org", REGISTRY), labels: [proxy] },
    },
  }),

  "owner.proxy-organization": defineRule({
    reads: OWNER.organization,
    category: "alert",
    test: labelled("proxy"),
    cases: {
      fires: { ...owner("Proxy Ltd", REGISTRY), labels: [proxy] },
      quiet: { ...owner("Org", REGISTRY), labels: [privacy] },
    },
  }),

  "owner.proxy-individual": defineRule({
    reads: OWNER.individual,
    category: "alert",
    test: labelled("proxy"),
    cases: {
      fires: { ...owner("Proxy", REGISTRY), labels: [proxy] },
      quiet: owner("Jane", REGISTRY),
    },
  }),

  "domain.registered-recently": defineRule({
    reads: whois.keys.registration,
    category: "alert",
    test(registration, { now }) {
      const time = new Date(registration.value).getTime();
      if (time > new Date(now).setMonth(now.getMonth() - 6)) {
        return { within: "6-months" };
      }
      if (time > new Date(now).setFullYear(now.getFullYear() - 1)) {
        return { within: "1-year" };
      }
      return false;
    },
    cases: {
      fires: finding(new Date(2026, 4, 15).toISOString()),
      quiet: finding(new Date(2016, 5, 15).toISOString()),
    },
  }),

  "domain.first-visit": defineRule({
    reads: HISTORY.history,
    category: "alert",
    test(visits, { now }) {
      const firstVisit = visits.value.at(0);
      if (firstVisit === undefined) return { when: "never" };
      if (first_visit_today(firstVisit, now)) return { when: "today" };
      return false;
    },
    cases: {
      fires: finding<string[]>([]),
      quiet: finding([new Date(2026, 0, 1).toISOString()]),
    },
  }),

  "domain.not-enough-history": defineRule({
    reads: HISTORY.history,
    category: "hint",
    test: (visits, { now }) =>
      first_visit_today(visits.value.at(0), now) ? {} : false,
    cases: {
      fires: finding([new Date(2026, 5, 15, 0, 1).toISOString()]),
      quiet: finding([new Date(2026, 5, 14, 23, 59).toISOString()]),
    },
  }),

  "server.blacklisted": defineRule({
    reads: blacklist.keys.blacklist,
    category: "decision",
    test: (blocked) => (blocked.value ? {} : false),
    cases: { fires: finding(true), quiet: finding(false) },
  }),

  "provider.url-shortener": defineRule({
    reads: provider.keys.type,
    category: "alert",
    test: (type) => (type.value === "url_shortener" ? {} : false),
    cases: {
      fires: finding<lookup.ProviderType>("url_shortener"),
      quiet: finding<lookup.ProviderType>("disposable_email"),
    },
  }),

  "provider.disposable-email": defineRule({
    reads: provider.keys.type,
    category: "alert",
    test: (type) => (type.value === "disposable_email" ? {} : false),
    cases: {
      fires: finding<lookup.ProviderType>("disposable_email"),
      quiet: finding<lookup.ProviderType>("url_shortener"),
    },
  }),
};

export type RuleId = keyof typeof RULES;
