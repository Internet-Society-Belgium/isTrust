import { fires, RuleId, rules } from "@istrust/rules";
import { expect, test } from "vitest";
import { pastPeriod } from "../components/date/text";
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

// The registration's text never contradicts its rules: "6 months ago" only
// once the domain is no longer "less than 6 months" old, and the same for a
// year. `pastPeriod` counts months as the rules do.
test("the registration text agrees with the registration rules", () => {
  const now = new Date(2026, 11, 26, 12);
  const months_in = (text: string) => {
    const match = /^(\d+) month/.exec(text);
    if (match) return Number(match[1]);
    if (/^(\d+) year/.test(text)) return 12;
    return 0;
  };
  for (let day = 0; day < 500; day++) {
    const date = new Date(now);
    date.setDate(date.getDate() - day);
    const finding = { value: date.toISOString(), sources: [] };
    const text = pastPeriod("en", finding.value, now);
    const under = (rule: RuleId) => fires(rule, finding, { now }, [finding]);
    const months = months_in(text);
    const label = `${finding.value}: ${text}`;
    expect(under("domain.registered-6-months"), label).toBe(months < 6);
    expect(
      under("domain.registered-6-months") || under("domain.registered-1-year"),
      label,
    ).toBe(months < 12);
  }
});
