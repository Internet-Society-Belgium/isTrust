import i18n from "@istrust/i18n";
import type { RuleId } from "@istrust/rules";

// The colour a statement takes, named after the colour tokens. It is not the
// rule's category: an alert can be amber or red, a decision green or red.
export type Tone = "good" | "warning" | "bad";

// What a rule says when it fires: its text in the user's language, its colour,
// and where it shows. A banner shows above the brief and always has a colour.
// On its row, the text explains the value on hover, or replaces it.
type Statement = {
  // eslint-disable-next-line no-unused-vars
  text: (lang: string) => string;
} & ({ show: "banner"; tone: Tone } | { show: "hover" | "text"; tone?: Tone });

// Every rule, in banner order: a banner shows above those after it.
export const STATEMENTS = {
  "server.blacklisted": {
    show: "banner",
    tone: "bad",
    text: (lang) => i18n("Known to be malicious", lang),
  },
  "provider.disposable-email": {
    show: "banner",
    tone: "warning",
    text: (lang) => i18n("Known to provide disposable email", lang),
  },
  "provider.url-shortener": {
    show: "banner",
    tone: "warning",
    text: (lang) => i18n("Known to redirect to another domain", lang),
  },
  "owner.verified-legitimacy": {
    show: "banner",
    tone: "good",
    text: (lang) => i18n("Legitimacy formally verified", lang),
  },
  "owner.verified-organization": {
    show: "banner",
    tone: "good",
    text: (lang) => i18n("Organization verified", lang),
  },
  "owner.verified-individual": {
    show: "banner",
    tone: "good",
    text: (lang) => i18n("Individual verified", lang),
  },
  "owner.privacy-organization": {
    show: "hover",
    tone: "warning",
    text: (lang) => i18n("Organization name should always be public", lang),
  },
  "owner.proxy-organization": {
    show: "hover",
    tone: "warning",
    text: (lang) => i18n("Used to mask the real owner", lang),
  },
  "owner.proxy-individual": {
    show: "hover",
    tone: "warning",
    text: (lang) => i18n("Used to mask the real owner", lang),
  },
  "owner.outdated-organization": {
    show: "hover",
    tone: "warning",
    text: (lang) => i18n("Verified before the current registration", lang),
  },
  "owner.outdated-individual": {
    show: "hover",
    tone: "warning",
    text: (lang) => i18n("Verified before the current registration", lang),
  },
  "owner.not-confirmed-organization": {
    show: "hover",
    tone: "warning",
    text: (lang) => i18n("Differs from the verified name", lang),
  },
  "owner.not-confirmed-individual": {
    show: "hover",
    tone: "warning",
    text: (lang) => i18n("Differs from the verified name", lang),
  },
  "domain.registered-6-months": {
    show: "hover",
    tone: "bad",
    text: (lang) => i18n("Registered less than 6 months ago", lang),
  },
  "domain.registered-1-year": {
    show: "hover",
    tone: "warning",
    text: (lang) => i18n("Registered less than 1 year ago", lang),
  },
  "domain.never-visited": {
    show: "text",
    tone: "warning",
    text: (lang) => i18n("Never visited", lang),
  },
  "domain.first-visit-today": {
    show: "hover",
    tone: "warning",
    text: (lang) => i18n("First visited less than 1 day ago", lang),
  },
  "domain.not-enough-history": {
    show: "text",
    text: (lang) => i18n("Not enough history", lang),
  },
} as const satisfies Record<RuleId, Statement>;

export type BannerRuleId = {
  [R in RuleId]: (typeof STATEMENTS)[R]["show"] extends "banner" ? R : never;
}[RuleId];

export type RowRuleId = Exclude<RuleId, BannerRuleId>;

// A rule's entry, read without its exact type.
export const statement = (rule: RuleId): Statement => STATEMENTS[rule];

export const BANNER_RULES = (Object.keys(STATEMENTS) as RuleId[]).filter(
  (rule): rule is BannerRuleId => STATEMENTS[rule].show === "banner",
);
