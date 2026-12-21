import { expect, test } from "vitest";
import { browser_name } from "./env";

const brands = (...names: string[]) => names.map((brand) => ({ brand }));

test("a build for one browser names it", () => {
  expect(browser_name("firefox")).toBe("Firefox");
  expect(browser_name("safari-ios")).toBe("Safari");
});

test("a major Chromium browser is named by its brand", () => {
  expect(
    browser_name("chrome", brands("Not)A;Brand", "Chromium", "Google Chrome")),
  ).toBe("Google Chrome");
  expect(
    browser_name("edge", brands("Microsoft Edge", "Not.A/Brand", "Chromium")),
  ).toBe("Microsoft Edge");
  expect(browser_name("chrome", brands("Chromium", "Opera"))).toBe("Opera");
});

test("Brave is named even when it hides its brand", () => {
  expect(browser_name("chrome", brands("Chromium"), true)).toBe("Brave");
});

test("another browser, or one with no brands, has no name", () => {
  expect(
    browser_name("chrome", brands("Not_A Brand", "Chromium")),
  ).toBeUndefined();
  expect(
    browser_name("chrome", brands("Chromium", "YaBrowser")),
  ).toBeUndefined();
  expect(browser_name("chrome")).toBeUndefined();
});
