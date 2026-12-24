import type { Key } from "@istrust/lookup";

// Which way what a rule says leans: a source's verdict for the website
// (positive), a source's verdict against it or an indicator attackers rely on
// most (negative), another indicator to notice (caution), or what a finding
// means (neutral). Only a source's verdict is positive: isTrust may raise a
// concern on its own, but never reassure.
export type RuleCategory = "positive" | "negative" | "caution" | "neutral";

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
export interface Rule<
  F,
  K extends Key<unknown> = Key<F>,
  C extends RuleCategory = RuleCategory,
> {
  reads: K;
  category: C;
  test(finding: F, ctx: Context, all: readonly F[]): boolean;
}

// Keeps the exact key the rule reads, so an item can only list rules that
// read its own key, and its exact category, so a view knows its colour.
export const defineRule = <K extends Key<unknown>, C extends RuleCategory>(
  rule: Rule<K extends Key<infer F> ? F : never, K, C>,
): Rule<K extends Key<infer F> ? F : never, K, C> => rule;
