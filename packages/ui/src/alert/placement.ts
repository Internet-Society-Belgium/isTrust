import i18n from "@istrust/i18n";
import type { RuleId, Statement } from "@istrust/rules";

// Where each rule's statements show: in a banner above the brief, or on the row
// of the finding they are about.
export const BANNER_RULES = [
  "server.blacklisted",
  "provider.disposable-email",
  "provider.url-shortener",
  "owner.verified-legitimacy",
  "owner.verified-organization",
  "owner.verified-individual",
] as const satisfies RuleId[];

type BannerRuleId = (typeof BANNER_RULES)[number];
type RowRuleId = Exclude<RuleId, BannerRuleId>;

export type Tone = "good" | "warning" | "bad";

interface Banner {
  type: Tone;
  // eslint-disable-next-line no-unused-vars
  text(lang: string): string;
}

interface RowAlert {
  type?: Tone;
  title?: string;
  text?: string;
}

export const BANNERS: Record<BannerRuleId, Banner> = {
  "server.blacklisted": {
    type: "bad",
    text: (lang) => i18n("Known to be malicious", lang),
  },
  "provider.disposable-email": {
    type: "warning",
    text: (lang) => i18n("Known to provide disposable email", lang),
  },
  "provider.url-shortener": {
    type: "warning",
    text: (lang) => i18n("Known to redirect to another domain", lang),
  },
  "owner.verified-legitimacy": {
    type: "good",
    text: (lang) => i18n("Legitimacy formally verified", lang),
  },
  "owner.verified-organization": {
    type: "good",
    text: (lang) => i18n("Organization verified", lang),
  },
  "owner.verified-individual": {
    type: "good",
    text: (lang) => i18n("Individual verified", lang),
  },
};

// A row alert colours the row (`type`), explains it (`title`), or replaces its
// text (`text`).
export const ROWS: Record<
  RowRuleId, // eslint-disable-next-line no-unused-vars
  (lang: string) => RowAlert
> = {
  "owner.privacy-organization": (lang) => ({
    type: "warning",
    title: i18n("Organization name should always be public", lang),
  }),
  "owner.proxy-organization": (lang) => ({
    type: "warning",
    title: i18n("Used to mask the real owner", lang),
  }),
  "owner.proxy-individual": (lang) => ({
    type: "warning",
    title: i18n("Used to mask the real owner", lang),
  }),
  "domain.registered-6-months": (lang) => ({
    type: "bad",
    title: i18n("Registered less than 6 months ago", lang),
  }),
  "domain.registered-1-year": (lang) => ({
    type: "warning",
    title: i18n("Registered less than 1 year ago", lang),
  }),
  "domain.never-visited": (lang) => ({
    type: "warning",
    text: i18n("Never visited", lang),
  }),
  "domain.first-visit-today": (lang) => ({
    type: "warning",
    title: i18n("First visited less than 1 day ago", lang),
  }),
  "domain.not-enough-history": (lang) => ({
    title: i18n("First visited less than 1 day ago", lang),
    text: i18n("Not enough history", lang),
  }),
};

export function is_banner(rule: RuleId): rule is BannerRuleId {
  return (BANNER_RULES as readonly RuleId[]).includes(rule);
}

// The banners to show: one per rule, in `BANNER_RULES` order, each with its
// statements.
export function banners(statements: Statement[]) {
  return BANNER_RULES.map((rule) => ({
    rule,
    statements: statements.filter((statement) => statement.rule === rule),
  })).filter((banner) => banner.statements.length > 0);
}
