import { expect, test } from "vitest";
import { CheckState, item_state, ItemState } from "./state";

const failure = new Error("Unexpected error");
const pending: CheckState = { status: "pending" };
const error: CheckState = { status: "error", error: failure };
const idle: CheckState = { status: "idle" };
const empty: CheckState = { status: "empty" };
const data: CheckState = { status: "found" };
const refreshing: CheckState = { status: "refreshing" };
const whois: CheckState = { status: "error", error: failure, check: "whois" };

test.each<[string, CheckState[], ItemState]>([
  ["one check has data", [data, empty], { state: "ready", more: false }],
  ["data, more on its way", [data, pending], { state: "ready", more: true }],
  ["data beside a failure", [error, data], { state: "ready", more: false }],
  ["data, running again", [refreshing, empty], { state: "ready", more: true }],
  ["every check pending", [pending, pending], { state: "loading" }],
  ["some failed, the rest pending", [error, pending], { state: "loading" }],
  ["done without data", [empty, empty], { state: "empty" }],
  [
    "done without data beside a failure",
    [empty, whois],
    { state: "error", error: failure, check: "whois" },
  ],
  [
    "every check failed",
    [error, error],
    { state: "error", error: failure, check: undefined },
  ],
  [
    "a failure names its check",
    [whois],
    { state: "error", error: failure, check: "whois" },
  ],
  ["no domain to check", [idle, idle], { state: "idle" }],
  ["no check declares the key", [], { state: "unavailable" }],
])("%s", (_, checks, state) => {
  expect(item_state(checks)).toStrictEqual(state);
});
