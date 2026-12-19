import { Finding, Findings, Key } from "@istrust/lookup";
import { Context, Rule, RuleCategory } from "./rule";
import { RuleId, rules } from "./rules";

export type { Context, Rule, RuleCategory, RuleId };
export { rules };

// Whether one rule fires on one finding of the key it reads.
export function fires(rule: RuleId, finding: Finding<unknown>, ctx: Context) {
  return (rules[rule] as Rule<Finding<unknown>>).test(finding, ctx);
}

// The findings a rule fires on.
export function findings_fired_on(
  rule: RuleId,
  found: Findings,
  ctx: Context,
): Finding<unknown>[] {
  return found
    .get(rules[rule].reads as Key<Finding<unknown>>)
    .filter((finding) => fires(rule, finding, ctx));
}
