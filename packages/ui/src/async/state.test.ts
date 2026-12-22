import { expect, test } from "vitest";
import {
  CheckState,
  item_state,
  ItemState,
  verification_state,
  VerificationState,
} from "./state";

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

const certificate = (state: CheckState): CheckState => ({
  ...state,
  verifies: true,
});
const certificateError: CheckState = {
  status: "error",
  error: failure,
  check: "certificate",
  verifies: true,
};

test.each<[string, CheckState[], ItemState]>([
  [
    "data, only a check that verifies is on its way",
    [data, certificate(pending)],
    { state: "ready", more: false },
  ],
  [
    "data, another check is on its way",
    [pending, certificate(data)],
    { state: "ready", more: true },
  ],
  [
    "nothing yet, only a check that verifies is on its way",
    [empty, certificate(pending)],
    { state: "loading" },
  ],
])("%s", (_, checks, state) => {
  expect(item_state(checks)).toStrictEqual(state);
});

type Standing = Parameters<typeof verification_state>[0];

test.each<[string, Standing, CheckState[], VerificationState]>([
  [
    "a source verified it",
    "verified",
    [data, certificate(pending)],
    { status: "verified" },
  ],
  [
    "a CA verified a previous owner",
    "outdated",
    [data, certificate(data)],
    { status: "outdated" },
  ],
  [
    "the certificate is on its way",
    "declared",
    [data, certificate(pending)],
    { status: "checking" },
  ],
  [
    "the certificate runs again",
    "declared",
    [data, certificate(refreshing)],
    { status: "checking" },
  ],
  [
    "the certificate found nothing",
    "declared",
    [data, certificate(empty)],
    { status: "declared" },
  ],
  [
    "the certificate found other names",
    "declared",
    [data, certificate(data)],
    { status: "declared" },
  ],
  [
    "the certificate failed",
    "declared",
    [data, certificateError],
    { status: "failed", error: failure, check: "certificate" },
  ],
  [
    "only checks that don't verify",
    "declared",
    [data, error],
    { status: "declared" },
  ],
])("verification_state: %s", (_, standing, checks, state) => {
  expect(verification_state(standing, checks)).toStrictEqual(state);
});

test("a CA's verification waits for the registration date", () => {
  expect(
    verification_state("pending", [data, certificate(data)]),
  ).toStrictEqual({
    status: "checking",
  });
});
