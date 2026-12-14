import * as lookup from "@istrust/lookup";
import { defineRule } from "./rule";

const { OWNER, HISTORY } = lookup;
const { whois, blacklist, provider } = lookup.CHECKS;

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

export const RULES = {
  "owner.verified-organization": defineRule({
    reads: OWNER.organization,
    category: "decision",
    test: verified,
  }),

  "owner.verified-individual": defineRule({
    reads: OWNER.individual,
    category: "decision",
    test: verified_individual,
  }),

  "owner.privacy-organization": defineRule({
    reads: OWNER.organization,
    category: "alert",
    test: labelled("privacy"),
  }),

  "owner.proxy-organization": defineRule({
    reads: OWNER.organization,
    category: "alert",
    test: labelled("proxy"),
  }),

  "owner.proxy-individual": defineRule({
    reads: OWNER.individual,
    category: "alert",
    test: labelled("proxy"),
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
  }),

  "domain.not-enough-history": defineRule({
    reads: HISTORY.history,
    category: "hint",
    test: (visits, { now }) =>
      first_visit_today(visits.value.at(0), now) ? {} : false,
  }),

  "server.blacklisted": defineRule({
    reads: blacklist.keys.blacklist,
    category: "decision",
    test: (blocked) => (blocked.value ? {} : false),
  }),

  "provider.url-shortener": defineRule({
    reads: provider.keys.type,
    category: "alert",
    test: (type) => (type.value === "url_shortener" ? {} : false),
  }),

  "provider.disposable-email": defineRule({
    reads: provider.keys.type,
    category: "alert",
    test: (type) => (type.value === "disposable_email" ? {} : false),
  }),
};

export type RuleId = keyof typeof RULES;
