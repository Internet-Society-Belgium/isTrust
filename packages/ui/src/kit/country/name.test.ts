import { expect, test } from "vitest";
import { regionName } from "./name";

test.each(["en", "fr", "nl"])("names a region in %s", (lang) => {
  expect(regionName("BE", lang)).toBe(
    new Intl.DisplayNames(lang, { type: "region" }).of("BE"),
  );
});

test("falls back to the code when it isn't a region code", () => {
  expect(regionName("not-a-code", "en")).toBe("not-a-code");
});

test("falls back to the code when the language is invalid", () => {
  expect(regionName("BE", "!")).toBe("BE");
});
