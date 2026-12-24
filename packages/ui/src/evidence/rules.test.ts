import { RuleId, rules } from "@istrust/rules";
import { expect, test } from "vitest";
import { BANNER_RULES, statement } from "./rules";

// A banner is always coloured: no neutral rule shows in one.
test("no neutral rule shows in a banner", () => {
  for (const rule of Object.keys(rules) as RuleId[]) {
    if (rules[rule].category === "neutral") {
      expect(statement(rule).show, rule).not.toBe("banner");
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
