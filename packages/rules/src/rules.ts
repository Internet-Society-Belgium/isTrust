import * as lookup from "@istrust/lookup";
import { current, standing } from "./owner";
import { Context, defineRule } from "./rule";

const { keys } = lookup;

// The strictest owner verification a certificate authority gave this finding
// for the current owner.
function ca_verification(finding: lookup.OwnerFinding<string>, ctx: Context) {
  return finding.sources
    .filter((source) => source.verifier === "ca" && current(source, ctx))
    .sort((a, b) => lookup.verification_rank(b) - lookup.verification_rank(a))
    .at(0)?.verification;
}

// Whether a CA verified the owner at this level, for the current owner.
// A CA verifies an individual's identity, never their legitimacy: only an
// individual validation certificate names one, and extended validation is for
// organizations.
function verified(level: lookup.OwnerVerification) {
  return (finding: lookup.OwnerFinding<string>, ctx: Context) =>
    ca_verification(finding, ctx) === level;
}

// Whether a source verified the finding for the current owner: a
// certificate authority or a registry.
function verified_by_any(finding: lookup.OwnerFinding<string>, ctx: Context) {
  return standing(finding, ctx) === "verified";
}

// Only a CA verified the finding, and before the domain's registration.
function outdated(finding: lookup.OwnerFinding<string>, ctx: Context) {
  return standing(finding, ctx) === "outdated";
}

// A declared finding that the verified findings of the same key don't confirm:
// the owner declared one name, and a source verified another. `confirms` says
// whether the verified values confirm the declared one.
function not_confirmed(
  confirms: (verified: string[], declared: string) => boolean,
) {
  return (
    finding: lookup.OwnerFinding<string>,
    ctx: Context,
    all: readonly lookup.OwnerFinding<string>[],
  ) => {
    // Only a declared finding: an outdated one has its own alert, and one still
    // being checked may turn out verified.
    if (standing(finding, ctx) !== "declared") return false;
    // A name `normalize` leaves no words of can't be compared.
    if (words(finding.value).length === 0) return false;
    const verified = all
      .filter((other) => other !== finding && verified_by_any(other, ctx))
      .map((other) => other.value)
      .filter((name) => words(name).length > 0);
    return verified.length > 0 && !confirms(verified, finding.value);
  };
}

// The words of a name, compared the way findings merge (case, accents and
// punctuation ignored); a hyphen separates words.
function words(value: string) {
  return String(lookup.normalize(value.replaceAll("-", " ")))
    .split(/\s+/)
    .filter((word) => word !== "");
}

// One of the verified names, compared the way findings merge: a domain may have
// several verified organizations.
const same_name = (verified: string[], declared: string) =>
  verified.some(
    (name) => lookup.normalize(name) === lookup.normalize(declared),
  );

const contains = (outer: string[], inner: string[]) =>
  inner.length > 0 && inner.every((word) => outer.includes(word));

// A certificate lists an individual's given name and surname as separate
// names, or a full name with a middle name: each verified name confirms a
// declared one when the words of one contain the other's.
const part_of_name = (verified: string[], declared: string) => {
  const declared_words = words(declared);
  return verified.every((name) => {
    const verified_words = words(name);
    return (
      contains(declared_words, verified_words) ||
      contains(verified_words, declared_words)
    );
  });
};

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

  // Countries are left out: whois gives a name or a code, the certificate a
  // code, and the country of residence may differ from that of incorporation.
  "owner.not-confirmed-organization": defineRule({
    reads: keys.owner.organization,
    category: "alert",
    test: not_confirmed(same_name),
  }),

  "owner.not-confirmed-individual": defineRule({
    reads: keys.owner.individual,
    category: "alert",
    test: not_confirmed(part_of_name),
  }),

  // A CA verified a previous owner: the domain was deleted and registered
  // again since its certificate was issued.
  "owner.outdated-organization": defineRule({
    reads: keys.owner.organization,
    category: "alert",
    test: outdated,
  }),

  "owner.outdated-individual": defineRule({
    reads: keys.owner.individual,
    category: "alert",
    test: outdated,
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
