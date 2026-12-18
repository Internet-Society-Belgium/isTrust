// How one check stands for an item: `idle` while there is no domain to check
// (none asked for, or not a valid one), still running, failed, or done, having
// found data for the item's key or not. `refreshing` found data and runs again
// (a reload). A failure names the check, for the bug report.
export type CheckState =
  | { status: "idle" | "pending" | "empty" | "found" | "refreshing" }
  | { status: "error"; error: Error; check?: string };

// What an item shows, from the checks that declare its key. A ready item has
// `more` while some of them are still pending.
export type ItemState =
  | { state: "ready"; more: boolean }
  | { state: "error"; error: Error; check?: string }
  | { state: "idle" | "loading" | "empty" | "unavailable" };

// No check means this platform can't find the key (`UnavailableError` says
// why). Otherwise the first that applies: data (kept while it reloads), still
// on its way, none found, failed, nothing to check yet.
export function item_state(checks: CheckState[]): ItemState {
  const any = (status: CheckState["status"]) =>
    checks.some((check) => check.status === status);

  if (checks.length === 0) return { state: "unavailable" };
  if (any("found") || any("refreshing")) {
    return { state: "ready", more: any("pending") || any("refreshing") };
  }
  if (any("pending")) return { state: "loading" };
  if (any("empty")) return { state: "empty" };
  const failed = checks.find((check) => check.status === "error");
  return failed
    ? { state: "error", error: failed.error, check: failed.check }
    : { state: "idle" };
}
