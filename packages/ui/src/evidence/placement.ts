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

export type RowRuleId = Exclude<RuleId, (typeof BANNER_RULES)[number]>;

// On a row, a message colours the value and explains it on hover. These rules'
// messages replace the value instead, with the given rule's message on hover.
export const REPLACES: Partial<Record<RowRuleId, RuleId | undefined>> = {
  "domain.never-visited": undefined,
  "domain.not-enough-history": "domain.first-visit-today",
};

// The banners to show: one per rule, in `BANNER_RULES` order, each with its
// statements.
export function banners(statements: Statement[]) {
  return BANNER_RULES.map((rule) => ({
    rule,
    statements: statements.filter((statement) => statement.rule === rule),
  })).filter((banner) => banner.statements.length > 0);
}
