import i18n from "@istrust/i18n";
import type { LabelId } from "@istrust/lookup";
import type { RuleId } from "@istrust/rules";

export type Tone = "good" | "warning" | "bad";

// How a rule shows: its message in the user's language, its colour, and where.
// A banner shows above the brief and always has a colour. On its row, the
// message explains the value on hover, or replaces it as the text.
type Evidence = {
  // eslint-disable-next-line no-unused-vars
  message: (lang: string) => string;
} & ({ show: "banner"; tone: Tone } | { show: "hover" | "text"; tone?: Tone });

// Every rule, in banner order: a banner shows above those after it.
export const EVIDENCE = {
  "server.blacklisted": {
    show: "banner",
    tone: "bad",
    message: (lang) => i18n("Known to be malicious", lang),
  },
  "provider.disposable-email": {
    show: "banner",
    tone: "warning",
    message: (lang) => i18n("Known to provide disposable email", lang),
  },
  "provider.url-shortener": {
    show: "banner",
    tone: "warning",
    message: (lang) => i18n("Known to redirect to another domain", lang),
  },
  "owner.verified-legitimacy": {
    show: "banner",
    tone: "good",
    message: (lang) => i18n("Legitimacy formally verified", lang),
  },
  "owner.verified-organization": {
    show: "banner",
    tone: "good",
    message: (lang) => i18n("Organization verified", lang),
  },
  "owner.verified-individual": {
    show: "banner",
    tone: "good",
    message: (lang) => i18n("Individual verified", lang),
  },
  "owner.privacy-organization": {
    show: "hover",
    tone: "warning",
    message: (lang) => i18n("Organization name should always be public", lang),
  },
  "owner.proxy-organization": {
    show: "hover",
    tone: "warning",
    message: (lang) => i18n("Used to mask the real owner", lang),
  },
  "owner.proxy-individual": {
    show: "hover",
    tone: "warning",
    message: (lang) => i18n("Used to mask the real owner", lang),
  },
  "owner.outdated-organization": {
    show: "hover",
    tone: "warning",
    message: (lang) => i18n("Verified before the current registration", lang),
  },
  "owner.outdated-individual": {
    show: "hover",
    tone: "warning",
    message: (lang) => i18n("Verified before the current registration", lang),
  },
  "owner.not-confirmed-organization": {
    show: "hover",
    tone: "warning",
    message: (lang) => i18n("Differs from the verified name", lang),
  },
  "owner.not-confirmed-individual": {
    show: "hover",
    tone: "warning",
    message: (lang) => i18n("Differs from the verified name", lang),
  },
  "domain.registered-6-months": {
    show: "hover",
    tone: "bad",
    message: (lang) => i18n("Registered less than 6 months ago", lang),
  },
  "domain.registered-1-year": {
    show: "hover",
    tone: "warning",
    message: (lang) => i18n("Registered less than 1 year ago", lang),
  },
  "domain.never-visited": {
    show: "text",
    tone: "warning",
    message: (lang) => i18n("Never visited", lang),
  },
  "domain.first-visit-today": {
    show: "hover",
    tone: "warning",
    message: (lang) => i18n("First visited less than 1 day ago", lang),
  },
  "domain.not-enough-history": {
    show: "text",
    message: (lang) => i18n("Not enough history", lang),
  },
} as const satisfies Record<RuleId, Evidence>;

export type BannerRuleId = {
  [R in RuleId]: (typeof EVIDENCE)[R]["show"] extends "banner" ? R : never;
}[RuleId];

export type RowRuleId = Exclude<RuleId, BannerRuleId>;

// A rule's entry, read without its exact type.
export const evidence = (rule: RuleId): Evidence => EVIDENCE[rule];

export const BANNER_RULES = (Object.keys(EVIDENCE) as RuleId[]).filter(
  (rule): rule is BannerRuleId => EVIDENCE[rule].show === "banner",
);

// What each label is, in the user's language.
// eslint-disable-next-line no-unused-vars
export const labels: Record<LabelId, (lang: string) => string> = {
  privacy: (lang) => i18n("Privacy service", lang),
  proxy: (lang) => i18n("Proxy service", lang),
};
