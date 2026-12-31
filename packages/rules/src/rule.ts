import type { Key } from "@istrust/lookup";

// Only a source's verdict is positive: isTrust never reassures on its own.
export type RuleCategory = "positive" | "negative" | "caution" | "neutral";

export interface Context {
  now: Date;
  registered?: Date | "pending";
}

// One outcome per rule: two outcomes are two rules.
export interface Rule<
  F,
  K extends Key<unknown> = Key<F>,
  C extends RuleCategory = RuleCategory,
> {
  reads: K;
  category: C;
  test(finding: F, ctx: Context, all: readonly F[]): boolean;
}

export const defineRule = <K extends Key<unknown>, C extends RuleCategory>(
  rule: Rule<K extends Key<infer F> ? F : never, K, C>,
): Rule<K extends Key<infer F> ? F : never, K, C> => rule;
