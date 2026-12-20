import * as lookup from "@istrust/lookup";
import { defineRule } from "./rule";

const { keys } = lookup;

// The strictest owner verification a certificate authority gave this finding.
function ca_verification(finding: lookup.OwnerFinding<string>) {
  return finding.sources
    .filter((source) => source.verifier === "ca")
    .sort((a, b) => lookup.verification_rank(b) - lookup.verification_rank(a))
    .at(0)?.verification;
}

// Whether a CA verified the owner at this level. A CA verifies an
// individual's identity, never their legitimacy: only an individual
// validation certificate names one, and extended validation is for
// organizations.
function verified(level: lookup.OwnerVerification) {
  return (finding: lookup.OwnerFinding<string>) =>
    ca_verification(finding) === level;
}

function labelled(id: lookup.LabelId) {
  return (finding: lookup.Finding<unknown>) =>
    finding.labels?.some((label) => label.id === id) === true;
}

function provider_type(type: lookup.ProviderType) {
  return (finding: lookup.Finding<lookup.ProviderType>) =>
    finding.value === type;
}

// Whether `date` is after `now` moved back by `months`.
function within_months(date: string, now: Date, months: number) {
  return (
    new Date(date).getTime() > new Date(now).setMonth(now.getMonth() - months)
  );
}

function first_visit_today(firstVisit: string | undefined, now: Date) {
  return (
    firstVisit === undefined ||
    new Date(firstVisit).toDateString() === now.toDateString()
  );
}

export const rules = {
  "owner.verified-legitimacy": defineRule({
    reads: keys.owner.organization,
    category: "decision",
    test: verified("legitimacy"),
  }),

  "owner.verified-organization": defineRule({
    reads: keys.owner.organization,
    category: "decision",
    test: verified("identity"),
  }),

  "owner.verified-individual": defineRule({
    reads: keys.owner.individual,
    category: "decision",
    test: verified("identity"),
  }),

  "owner.privacy-organization": defineRule({
    reads: keys.owner.organization,
    category: "alert",
    test: labelled("privacy"),
  }),

  "owner.proxy-organization": defineRule({
    reads: keys.owner.organization,
    category: "alert",
    test: labelled("proxy"),
  }),

  "owner.proxy-individual": defineRule({
    reads: keys.owner.individual,
    category: "alert",
    test: labelled("proxy"),
  }),

  "domain.registered-6-months": defineRule({
    reads: keys.domain.registration,
    category: "alert",
    test: (registration, { now }) => within_months(registration.value, now, 6),
  }),

  "domain.registered-1-year": defineRule({
    reads: keys.domain.registration,
    category: "alert",
    test: (registration, { now }) =>
      !within_months(registration.value, now, 6) &&
      within_months(registration.value, now, 12),
  }),

  "domain.never-visited": defineRule({
    reads: keys.domain.history,
    category: "alert",
    test: (visits) => visits.value.length === 0,
  }),

  "domain.first-visit-today": defineRule({
    reads: keys.domain.history,
    category: "alert",
    test: (visits, { now }) =>
      visits.value.length > 0 && first_visit_today(visits.value[0], now),
  }),

  "domain.not-enough-history": defineRule({
    reads: keys.domain.history,
    category: "hint",
    test: (visits, { now }) => first_visit_today(visits.value.at(0), now),
  }),

  "server.blacklisted": defineRule({
    reads: keys.server.blacklist,
    category: "decision",
    test: (blocked) => blocked.value,
  }),

  "provider.url-shortener": defineRule({
    reads: keys.provider.type,
    category: "alert",
    test: provider_type("url_shortener"),
  }),

  "provider.disposable-email": defineRule({
    reads: keys.provider.type,
    category: "alert",
    test: provider_type("disposable_email"),
  }),
};

export type RuleId = keyof typeof rules;
