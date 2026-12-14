import { Finding, Findings, Key, normalize } from "@istrust/lookup";
import { RuleId, RULES } from "./registry";
import { Context, Params, Rule, RuleCategory } from "./rule";

export type { Context, Params, Rule, RuleCategory, RuleId };
export { RULES };

// What a rule said about one finding. `key` and `value` say which finding: a
// view shows the statement next to it.
export interface Statement {
  id: string;
  rule: RuleId;
  params: Params;
  key: Key<unknown>;
  value: unknown;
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
  return (Object.entries(RULES) as [RuleId, Rule<Finding<unknown>>][]).flatMap(
    ([rule, { reads, ...definition }]) =>
      found.get(reads).flatMap((finding) => {
        const params = definition.test(finding, ctx);
        if (params === false) return [];
        return [
          {
            id: statement_id(rule, reads, finding.value),
            rule,
            params,
            key: reads,
            value: finding.value,
            finding,
          },
        ];
      }),
  );
}
