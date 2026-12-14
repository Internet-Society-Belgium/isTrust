import { Finding, Findings, Key, normalize } from "@istrust/lookup";
import { RuleId, rules } from "./registry";
import { Context, Rule, RuleCategory } from "./rule";

export type { Context, Rule, RuleCategory, RuleId };
export { rules };

// What a rule said about one finding: a view shows the statement next to it.
// The rule's `reads` is the finding's key.
export interface Statement {
  id: string;
  rule: RuleId;
  finding: Finding<unknown>;
}

// Same rule, key and value give the same ID, whichever check found the value.
// Only text values tell findings of one key apart; the other keys hold one
// finding.
function statement_id(rule: RuleId, key: Key<unknown>, value: unknown) {
  return typeof value === "string"
    ? `${rule}|${key.id}|${String(normalize(value))}`
    : `${rule}|${key.id}`;
}

// The statements of every rule whose key has findings.
export function evaluate(found: Findings, ctx: Context): Statement[] {
  return (Object.entries(rules) as [RuleId, Rule<Finding<unknown>>][]).flatMap(
    ([rule, definition]) =>
      found
        .get(definition.reads)
        .filter((finding) => definition.test(finding, ctx))
        .map((finding) => ({
          id: statement_id(rule, definition.reads, finding.value),
          rule,
          finding,
        })),
  );
}
