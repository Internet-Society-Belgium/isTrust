import { expect, test } from "vitest";
import { browser_name } from "./env";

test("the browser is named after the build, in brackets", () => {
  expect(browser_name("chrome", "en")).toBe("Your browser (Chrome)");
  expect(browser_name("edge", "en")).toBe("Your browser (Microsoft Edge)");
  expect(browser_name("firefox", "fr")).toBe("Votre navigateur (Firefox)");
  expect(browser_name("safari-ios", "nl")).toBe("Uw browser (Safari)");
});

test("a build for no known browser is your browser", () => {
  expect(browser_name("other", "en")).toBe("Your browser");
});
