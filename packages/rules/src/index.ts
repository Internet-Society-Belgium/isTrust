import { Finding, Findings } from "@istrust/lookup";
import { OwnerStanding, registration, standing, uncompared } from "./owner";
import { Context, Rule, RuleCategory } from "./rule";
import { RuleId, rules } from "./rules";

export type { Context, OwnerStanding, Rule, RuleCategory, RuleId };
export { registration, rules, standing, uncompared };

// Whether one rule fires on one finding of the key it reads. `all` is every
// finding of that key, `finding` among them.
export function fires(
  rule: RuleId,
  finding: Finding<unknown>,
  ctx: Context,
  all: readonly Finding<unknown>[],
) {
  return (rules[rule] as Rule<Finding<unknown>>).test(finding, ctx, all);
}

// The findings a rule fires on.
export function fired(
  rule: RuleId,
  found: Findings,
  ctx: Context,
): Finding<unknown>[] {
  const all = found.get(rules[rule].reads);
  return all.filter((finding) => fires(rule, finding, ctx, all));
}
