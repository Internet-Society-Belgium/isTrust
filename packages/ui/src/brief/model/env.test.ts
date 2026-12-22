import { expect, test } from "vitest";
import { browser_name } from "./env";

test("the browser is named after the build", () => {
  expect(browser_name("chrome", "en")).toBe("Chromium");
  expect(browser_name("edge", "en")).toBe("Microsoft Edge");
  expect(browser_name("firefox", "en")).toBe("Firefox");
  expect(browser_name("safari-ios", "en")).toBe("Safari");
});

test("a build for no known browser is this browser", () => {
  expect(browser_name("other", "en")).toBe("This browser");
  expect(browser_name("other", "fr")).toBe("Ce navigateur");
});
