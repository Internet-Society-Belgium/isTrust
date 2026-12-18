import { RuleId, rules } from "@istrust/rules";
import { expect, test } from "vitest";
import { BANNER_RULES, statement } from "./rules";

// A rule's category sets how its statement shows.
test("decisions show as banners, alerts amber or red, hints plain", () => {
  for (const rule of Object.keys(rules) as RuleId[]) {
    const { show, tone } = statement(rule);
    switch (rules[rule].category) {
      case "decision":
        expect(show, rule).toBe("banner");
        expect(tone, rule).toBeDefined();
        break;
      case "alert":
        expect(["warning", "bad"], rule).toContain(tone);
        break;
      case "hint":
        expect(tone, rule).toBeUndefined();
        break;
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
