import type { Key } from "@istrust/lookup";

// What a rule says: an indicator to notice (alert), what a finding means
// (hint), or a verdict a source gave (decision).
export type RuleCategory = "alert" | "hint" | "decision";

export interface Context {
  now: Date;
}

// Reads the findings of one key. `test` says whether the rule fires on a
// finding. A rule has one outcome: two outcomes are two rules.
export interface Rule<F> {
  reads: Key<F>;
  category: RuleCategory;
  test(finding: F, ctx: Context): boolean;
}

export const defineRule = <F>(rule: Rule<F>) => rule;
