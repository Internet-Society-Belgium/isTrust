import i18n from "@istrust/i18n";
import type { LabelId } from "@istrust/lookup";
import { RuleId, rules } from "@istrust/rules";

export type Tone = "good" | "warning" | "bad";

// What each rule says, in the user's language.
// eslint-disable-next-line no-unused-vars
export const messages: Record<RuleId, (lang: string) => string> = {
  "owner.verified-legitimacy": (lang) =>
    i18n("Legitimacy formally verified", lang),
  "owner.verified-organization": (lang) => i18n("Organization verified", lang),
  "owner.verified-individual": (lang) => i18n("Individual verified", lang),
  "owner.privacy-organization": (lang) =>
    i18n("Organization name should always be public", lang),
  "owner.proxy-organization": (lang) =>
    i18n("Used to mask the real owner", lang),
  "owner.proxy-individual": (lang) => i18n("Used to mask the real owner", lang),
  "domain.registered-6-months": (lang) =>
    i18n("Registered less than 6 months ago", lang),
  "domain.registered-1-year": (lang) =>
    i18n("Registered less than 1 year ago", lang),
  "domain.never-visited": (lang) => i18n("Never visited", lang),
  "domain.first-visit-today": (lang) =>
    i18n("First visited less than 1 day ago", lang),
  "domain.not-enough-history": (lang) => i18n("Not enough history", lang),
  "server.blacklisted": (lang) => i18n("Known to be malicious", lang),
  "provider.url-shortener": (lang) =>
    i18n("Known to redirect to another domain", lang),
  "provider.disposable-email": (lang) =>
    i18n("Known to provide disposable email", lang),
};

// What each label is, in the user's language.
// eslint-disable-next-line no-unused-vars
export const labels: Record<LabelId, (lang: string) => string> = {
  privacy: (lang) => i18n("Privacy service", lang),
  proxy: (lang) => i18n("Proxy service", lang),
};

// The alerts that are bad news rather than a warning.
const BAD_ALERTS: RuleId[] = [
  "domain.registered-6-months",
  "domain.never-visited",
  "domain.first-visit-today",
];

// A decision's tone is the verdict its source gave.
const DECISIONS: Partial<Record<RuleId, Tone>> = {
  "server.blacklisted": "bad",
  "owner.verified-legitimacy": "good",
  "owner.verified-organization": "good",
  "owner.verified-individual": "good",
};

// The colour of a rule's message. A hint has none.
export function tone(rule: RuleId): Tone | undefined {
  switch (rules[rule].category) {
    case "decision":
      return DECISIONS[rule];
    case "alert":
      return BAD_ALERTS.includes(rule) ? "bad" : "warning";
    case "hint":
      return undefined;
  }
}
