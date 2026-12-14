import { Finding, Findings } from "@istrust/lookup";
import { Context, Rule, RuleCategory } from "./rule";
import { RuleId, rules } from "./rules";

export type { Context, Rule, RuleCategory, RuleId };
export { rules };

// What a rule said about one finding: a view shows the statement next to it.
// The rule's `reads` is the finding's key.
export interface Statement {
  rule: RuleId;
  finding: Finding<unknown>;
}

// Whether one rule fires on one finding of the key it reads.
export function fires(rule: RuleId, finding: Finding<unknown>, ctx: Context) {
  return (rules[rule] as Rule<Finding<unknown>>).test(finding, ctx);
}

// The statements of every rule whose key has findings.
export function evaluate(found: Findings, ctx: Context): Statement[] {
  return (Object.keys(rules) as RuleId[]).flatMap((rule) =>
    found
      .get(rules[rule].reads)
      .filter((finding) => fires(rule, finding, ctx))
      .map((finding) => ({ rule, finding })),
  );
}
