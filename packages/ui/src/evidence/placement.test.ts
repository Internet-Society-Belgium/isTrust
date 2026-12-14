import { RuleId, rules, Statement } from "@istrust/rules";
import { expect, test } from "vitest";
import { tone } from "./messages";
import { BANNER_RULES, banners } from "./placement";

const statement = (rule: RuleId, value: string): Statement => ({
  rule,
  finding: { value, sources: [] },
});

test("banners group statements by rule, in banner order", () => {
  const legitimacy = statement("owner.verified-legitimacy", "Legit");
  const identity = statement("owner.verified-organization", "Org");
  const other = statement("owner.verified-organization", "Other");
  const person = statement("owner.verified-individual", "Jane");
  const proxy = statement("owner.proxy-organization", "Proxy");

  expect(banners([person, identity, proxy, other, legitimacy])).toStrictEqual([
    { rule: "owner.verified-legitimacy", statements: [legitimacy] },
    { rule: "owner.verified-organization", statements: [identity, other] },
    { rule: "owner.verified-individual", statements: [person] },
  ]);
});

test("every banner and every decision has a tone", () => {
  for (const rule of Object.keys(rules) as RuleId[]) {
    const banner = (BANNER_RULES as readonly RuleId[]).includes(rule);
    if (banner || rules[rule].category === "decision") {
      expect(tone(rule), rule).toBeDefined();
    }
  }
});

test("recent registration and first visits are bad, other alerts warn", () => {
  expect(tone("domain.registered-6-months")).toBe("bad");
  expect(tone("domain.never-visited")).toBe("bad");
  expect(tone("domain.first-visit-today")).toBe("bad");
  expect(tone("domain.registered-1-year")).toBe("warning");
  expect(tone("owner.proxy-organization")).toBe("warning");
  expect(tone("server.blacklisted")).toBe("bad");
  expect(tone("owner.verified-organization")).toBe("good");
  expect(tone("domain.not-enough-history")).toBeUndefined();
});
