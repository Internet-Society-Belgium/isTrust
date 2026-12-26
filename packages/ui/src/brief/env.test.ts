import { expect, test } from "vitest";
import { browser_name } from "./env";

test("the browser is named after the build", () => {
  expect(browser_name("chrome")).toBe("Chrome");
  expect(browser_name("edge")).toBe("Microsoft Edge");
  expect(browser_name("firefox")).toBe("Firefox");
  expect(browser_name("safari-ios")).toBe("Safari");
});

test("a build for no known browser is named after its target", () => {
  expect(browser_name("opera")).toBe("opera");
});
