import { describe, expect, test } from "vitest";
import { COMMON_NAMES } from "./aliases";
import { normalize_country } from "./index";
import { NAME_TO_CODE } from "./names";

describe("normalize_country", () => {
  test.each([
    ["US", "US"],
    ["us", "US"],
    ["  be  ", "BE"],
    ["UK", "GB"],
    ["gb", "GB"],
    ["XK", "XK"],
    ["Kosovo", "XK"],
    ["United States", "US"],
    ["united states", "US"],
    ["Belgium", "BE"],
    ["United States of America", "US"],
    ["Korea, Republic of", "KR"],
    ["USA", "US"],
    ["bel", "BE"],
    ["Bel", "BE"],
    ["Russia", "RU"],
    ["Turkey", "TR"],
    ["The Netherlands", "NL"],
  ])("%j -> %j", (input, expected) => {
    expect(normalize_country(input)).toBe(expected);
  });

  test.each([
    "REDACTED",
    "DATA REDACTED",
    "ZZ",
    "EU",
    "A1",
    "XX",
    "",
    "   ",
    "Atlantis",
    "constructor",
    "__proto__",
    undefined,
  ])("drops %j", (input) => {
    expect(normalize_country(input)).toBeUndefined();
  });

  test.each([...COMMON_NAMES])(
    "common name %j -> an ISO code",
    (name, code) => {
      expect(new Set(NAME_TO_CODE.values()).has(code)).toBe(true);
      expect(normalize_country(name)).toBe(code);
    },
  );
});
