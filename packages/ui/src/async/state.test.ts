import { describe, expect, test } from "vitest";
import { CheckState, item_state, partly_pending } from "./state";

const pending: CheckState = { status: "pending", has: false };
const error: CheckState = { status: "error", has: false };
const idle: CheckState = { status: "idle", has: false };
const empty: CheckState = { status: "done", has: false };
const data: CheckState = { status: "done", has: true };

describe("item_state", () => {
  test.each<[string, CheckState[], string]>([
    ["one check has data", [data, pending], "ready"],
    ["data beside a failure", [error, data], "ready"],
    ["every check pending", [pending, pending], "loading"],
    ["some failed, the rest pending", [error, pending], "loading"],
    ["done without data", [empty, empty], "empty"],
    ["done without data beside a failure", [empty, error], "empty"],
    ["every check failed", [error, error], "error"],
    ["no domain to check", [idle, idle], "idle"],
    ["no check declares the key", [], "unavailable"],
  ])("%s", (_, checks, state) => {
    expect(item_state(checks)).toBe(state);
  });
});

test("partly pending while some, but not all, checks are pending", () => {
  expect(partly_pending([data, pending])).toBe(true);
  expect(partly_pending([pending, pending])).toBe(false);
  expect(partly_pending([data, empty])).toBe(false);
  expect(partly_pending([])).toBe(false);
});
