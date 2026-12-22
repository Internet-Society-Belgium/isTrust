import { expect, test } from "vitest";
import { browser_source } from "./env";

test("the source is your browser, detailed with the build's browser", () => {
  expect(browser_source("chrome", "en")).toStrictEqual({
    browser: "Your browser",
    detail: "Chrome",
  });
  expect(browser_source("edge", "fr")).toStrictEqual({
    browser: "Votre navigateur",
    detail: "Microsoft Edge",
  });
  expect(browser_source("safari-ios", "nl")).toStrictEqual({
    browser: "Uw browser",
    detail: "Safari",
  });
});

test("a build for no known browser has no detail", () => {
  expect(browser_source("other", "en")).toStrictEqual({
    browser: "Your browser",
  });
});
