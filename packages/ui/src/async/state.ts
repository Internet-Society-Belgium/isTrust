// How one check stands for an item: `idle` while there is no domain to check
// (none asked for, or not a valid one), still running, failed, or done, having
// found data for the item's key or not.
export type CheckState =
  | { status: "idle" | "pending" | "empty" | "found" }
  | { status: "error"; error: Error };

// What an item shows, from the checks that declare its key. A ready item has
// `more` while some of them are still pending.
export type ItemState =
  | { state: "ready"; more: boolean }
  | { state: "error"; error: Error }
  | { state: "idle" | "loading" | "empty" | "unavailable" };

// No check means this platform can't find the key (`UnavailableError` says
// why). Otherwise the first that applies: data, still on its way, none found,
// failed, nothing to check yet.
export function item_state(checks: CheckState[]): ItemState {
  const any = (status: CheckState["status"]) =>
    checks.some((check) => check.status === status);

  if (checks.length === 0) return { state: "unavailable" };
  if (any("found")) return { state: "ready", more: any("pending") };
  if (any("pending")) return { state: "loading" };
  if (any("empty")) return { state: "empty" };
  const failed = checks.find((check) => check.status === "error");
  return failed ? { state: "error", error: failed.error } : { state: "idle" };
}
