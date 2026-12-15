import type { RuleId } from "@istrust/rules";

// Where each rule shows: in a banner above the brief, in this order, or on the
// row of the finding it fires on.
export const BANNER_RULES = [
  "server.blacklisted",
  "provider.disposable-email",
  "provider.url-shortener",
  "owner.verified-legitimacy",
  "owner.verified-organization",
  "owner.verified-individual",
] as const satisfies RuleId[];

export type RowRuleId = Exclude<RuleId, (typeof BANNER_RULES)[number]>;

// On a row, a message colours the value and explains it on hover. These rules'
// messages replace the value instead.
export const REPLACES: RowRuleId[] = [
  "domain.never-visited",
  "domain.not-enough-history",
];
