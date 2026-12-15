import { RuleId, rules } from "@istrust/rules";
import { expect, test } from "vitest";
import { tone } from "./messages";
import { BANNER_RULES } from "./placement";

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
