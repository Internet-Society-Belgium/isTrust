import i18n from "@istrust/i18n";
import type { Params, RuleId, Statement } from "@istrust/rules";

// Where each rule's statements show: in a banner above the brief, or on the row
// of the finding they are about.
export const BANNER_RULES = [
  "server.blacklisted",
  "provider.disposable-email",
  "provider.url-shortener",
  "owner.verified-organization",
  "owner.verified-individual",
] as const satisfies RuleId[];

type BannerRuleId = (typeof BANNER_RULES)[number];
type RowRuleId = Exclude<RuleId, BannerRuleId>;

export type Tone = "good" | "warning" | "bad";

interface Banner {
  type: Tone;
  // eslint-disable-next-line no-unused-vars
  text(params: Params, lang: string): string;
}

interface RowAlert {
  type?: Tone;
  title?: string;
  text?: string;
}

export const BANNERS: Record<BannerRuleId, Banner> = {
  "server.blacklisted": {
    type: "bad",
    text: (_, lang) => i18n("Known to be malicious", lang),
  },
  "provider.disposable-email": {
    type: "warning",
    text: (_, lang) => i18n("Known to provide disposable email", lang),
  },
  "provider.url-shortener": {
    type: "warning",
    text: (_, lang) => i18n("Known to redirect to another domain", lang),
  },
  "owner.verified-organization": {
    type: "good",
    text: ({ level }, lang) =>
      level === "legitimacy"
        ? i18n("Legitimacy formally verified", lang)
        : i18n("Organization verified", lang),
  },
  "owner.verified-individual": {
    type: "good",
    text: (_, lang) => i18n("Individual verified", lang),
  },
};

// A row alert colours the row (`type`), explains it (`title`), or replaces its
// text (`text`).
export const ROWS: Record<
  RowRuleId, // eslint-disable-next-line no-unused-vars
  (params: Params, lang: string) => RowAlert
> = {
  "owner.privacy-organization": (_, lang) => ({
    type: "warning",
    title: i18n("Organization name should always be public", lang),
  }),
  "owner.proxy-organization": (_, lang) => ({
    type: "warning",
    title: i18n("Used to mask the real owner", lang),
  }),
  "owner.proxy-individual": (_, lang) => ({
    type: "warning",
    title: i18n("Used to mask the real owner", lang),
  }),
  "domain.registered-recently": ({ within }, lang) =>
    within === "6-months"
      ? {
          type: "bad",
          title: i18n("Registered less than 6 months ago", lang),
        }
      : {
          type: "warning",
          title: i18n("Registered less than 1 year ago", lang),
        },
  "domain.first-visit": ({ when }, lang) =>
    when === "never"
      ? { type: "warning", text: i18n("Never visited", lang) }
      : {
          type: "warning",
          title: i18n("First visited less than 1 day ago", lang),
        },
  "domain.not-enough-history": (_, lang) => ({
    title: i18n("First visited less than 1 day ago", lang),
    text: i18n("Not enough history", lang),
  }),
};

export function is_banner(rule: RuleId): rule is BannerRuleId {
  return (BANNER_RULES as readonly RuleId[]).includes(rule);
}

const LEVELS = ["legitimacy", "identity", undefined];

// The banners to show: one per rule and `level`, in `BANNER_RULES` order, each
// with its statements.
export function banners(statements: Statement[]) {
  return BANNER_RULES.flatMap((rule) =>
    LEVELS.map((level) => {
      const params: Params = level === undefined ? {} : { level };
      return {
        rule,
        params,
        statements: statements.filter(
          (statement) =>
            statement.rule === rule && statement.params.level === level,
        ),
      };
    }),
  ).filter((banner) => banner.statements.length > 0);
}
