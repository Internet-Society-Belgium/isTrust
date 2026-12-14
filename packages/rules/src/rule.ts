import type { Key } from "@istrust/lookup";

// What a statement is: a warning (alert), a weak signal (hint), or a verdict a
// source gave (decision).
export type RuleCategory = "alert" | "hint" | "decision";

export interface Context {
  now: Date;
}

export type Params = Record<string, string>;

// Reads the findings of one key. `test` returns the statement's params when the
// rule fires on a finding, `false` otherwise. `cases` holds one finding it
// fires on and one it stays quiet on, checked by the tests.
export interface Rule<F> {
  reads: Key<F>;
  category: RuleCategory;
  test(finding: F, ctx: Context): Params | false;
  cases: { fires: F; quiet: F };
}

export const defineRule = <F>(rule: Rule<F>) => rule;
