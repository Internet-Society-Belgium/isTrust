import { expect, test } from "vitest";
import { FLAGS, OTHER } from "./flags";

test("each flag is its shapes only: no square, no mask, no id", () => {
  for (const [code, shapes] of Object.entries({ ...FLAGS, OTHER })) {
    expect(shapes, code).toMatch(/^</);
    expect(shapes, code).not.toMatch(/<svg|<mask|\bid=|url\(#/);
  }
});

test("every country a source names has its flag", () => {
  for (const code of [
    "AT",
    "BE",
    "CA",
    "CH",
    "CZ",
    "DE",
    "FR",
    "GB",
    "LU",
    "NL",
    "SE",
    "US",
  ]) {
    expect(FLAGS[code], code).toBeDefined();
  }
  expect(Object.keys(FLAGS)).toHaveLength(249);
});
