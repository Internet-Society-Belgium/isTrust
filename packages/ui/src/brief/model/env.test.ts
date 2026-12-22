import { afterEach, expect, test, vi } from "vitest";
import { browser_name } from "./env";

const chromium = (...brands: string[]) =>
  vi.stubGlobal("navigator", {
    userAgentData: { brands: brands.map((brand) => ({ brand })) },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

test("a major Chromium browser is named by its brand, whatever the build", () => {
  chromium("Not)A;Brand", "Chromium", "Google Chrome");
  expect(browser_name("chrome", "en")).toBe("Google Chrome");
  chromium("Microsoft Edge", "Not.A/Brand", "Chromium");
  expect(browser_name("chrome", "en")).toBe("Microsoft Edge");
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

test("a browser that does not tell is named after the build", () => {
  vi.stubGlobal("navigator", {});
  expect(browser_name("firefox", "en")).toBe("Firefox");
  expect(browser_name("safari-ios", "en")).toBe("Safari");
  expect(browser_name("edge", "en")).toBe("Microsoft Edge");
  chromium("Not_A Brand", "Chromium");
  expect(browser_name("chrome", "en")).toBe("Google Chrome");
});

test("a build for no known browser is this browser", () => {
  vi.stubGlobal("navigator", {});
  expect(browser_name("other", "en")).toBe("This browser");
  expect(browser_name("other", "fr")).toBe("Ce navigateur");
});
