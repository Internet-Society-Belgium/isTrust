import type { Key } from "@istrust/lookup";

// What a statement is: a warning (alert), a weak signal (hint), or a verdict a
// source gave (decision).
export type RuleCategory = "alert" | "hint" | "decision";

export interface Context {
  now: Date;
}

export type Params = Record<string, string>;

// Reads the findings of one key. `test` returns the statement's params when the
// rule fires on a finding, `false` otherwise.
export interface Rule<F> {
  reads: Key<F>;
  category: RuleCategory;
  test(finding: F, ctx: Context): Params | false;
}

export const defineRule = <F>(rule: Rule<F>) => rule;
