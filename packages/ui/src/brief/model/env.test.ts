import { afterEach, expect, test, vi } from "vitest";
import { browser_name } from "./env";

const chromium = (...brands: string[]) =>
  vi.stubGlobal("navigator", {
    userAgentData: { brands: brands.map((brand) => ({ brand })) },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

test("a build for one browser names it", () => {
  expect(browser_name("firefox", "en")).toBe("Firefox");
  expect(browser_name("safari-ios", "en")).toBe("Safari");
});

test("a major Chromium browser is named by its brand", () => {
  chromium("Not)A;Brand", "Chromium", "Google Chrome");
  expect(browser_name("chrome", "en")).toBe("Google Chrome");
  chromium("Microsoft Edge", "Not.A/Brand", "Chromium");
  expect(browser_name("edge", "en")).toBe("Microsoft Edge");
  chromium("Chromium", "Opera");
  expect(browser_name("chrome", "en")).toBe("Opera");
});

test("Brave is named even when it hides its brand", () => {
  vi.stubGlobal("navigator", {
    brave: {},
    userAgentData: { brands: [{ brand: "Chromium" }] },
  });
  expect(browser_name("chrome", "en")).toBe("Brave");
});

test("another browser, or one with no brands, is this browser", () => {
  chromium("Not_A Brand", "Chromium");
  expect(browser_name("chrome", "en")).toBe("This browser");
  chromium("Chromium", "YaBrowser");
  expect(browser_name("chrome", "fr")).toBe("Ce navigateur");
  vi.stubGlobal("navigator", {});
  expect(browser_name("chrome", "en")).toBe("This browser");
});
