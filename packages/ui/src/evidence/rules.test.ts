import { RuleId, rules } from "@istrust/rules";
import { expect, test } from "vitest";
import { BANNER_RULES, evidence } from "./rules";

test("decisions have a colour, hints have none", () => {
  for (const rule of Object.keys(rules) as RuleId[]) {
    const { tone } = evidence(rule);
    if (rules[rule].category === "decision") {
      expect(tone, rule).toBeDefined();
    }
    if (rules[rule].category === "hint") {
      expect(tone, rule).toBeUndefined();
    }
  }
});

test("banners show in the table's order", () => {
  expect(BANNER_RULES).toStrictEqual([
    "server.blacklisted",
    "provider.disposable-email",
    "provider.url-shortener",
    "owner.verified-legitimacy",
    "owner.verified-organization",
    "owner.verified-individual",
  ]);
});
