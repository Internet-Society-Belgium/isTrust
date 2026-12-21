import { expect, test } from "vitest";
import type { ItemState } from "../../async/state";
import { shield } from "./shield";

test.each<[string, boolean | undefined, ItemState["state"], string]>([
  ["DNSSEC on", true, "ready", "protected"],
  ["DNSSEC off", false, "ready", "unprotected"],
  ["no answer yet, still loading", undefined, "loading", "unknown"],
  ["no answer yet, nothing to show", undefined, "empty", "unanswered"],
  ["no answer yet, failed", undefined, "error", "unanswered"],
  ["answer wins over an empty state", true, "empty", "protected"],
  ["nothing to check yet", undefined, "idle", "unknown"],
  ["app can't check DNSSEC", undefined, "unavailable", "unknown"],
  ["answer while more checks run", true, "ready", "protected"],
  ["DNSSEC off, another check failed", false, "error", "unprotected"],
])("%s", (_, protection, state, expected) => {
  expect(shield(protection, state)).toBe(expected);
});
