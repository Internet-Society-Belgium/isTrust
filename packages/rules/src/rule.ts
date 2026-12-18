import type { Key } from "@istrust/lookup";

// What a rule says: an indicator to notice (alert), what a finding means
// (hint), or a verdict a source gave (decision).
export type RuleCategory = "alert" | "hint" | "decision";

// What every rule is tested against: the date of the brief, and when the
// domain was registered: a date, `pending` while whois may still give one, or
// none.
export interface Context {
  now: Date;
  registered?: Date | "pending";
}

// Reads the findings of one key. `test` says whether the rule fires on a
// finding; `all` is every finding of that key, this one among them, for a rule
// that compares a finding with the others. A rule has one outcome: two outcomes
// are two rules.
export interface Rule<F, K extends Key<unknown> = Key<F>> {
  reads: K;
  category: RuleCategory;
  test(finding: F, ctx: Context, all: readonly F[]): boolean;
}

// Keeps the exact key the rule reads, so an item can only list rules that
// read its own key.
export const defineRule = <K extends Key<unknown>>(
  rule: Rule<K extends Key<infer F> ? F : never, K>,
) => rule;
