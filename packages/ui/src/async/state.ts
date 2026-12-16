// How one check stands for an item: `idle` while there is no domain to check
// (none asked for, or not a valid one), still running, failed, or done. `has` is
// true when it found data for the item's key, and `error` is why it failed.
export interface CheckState {
  status: "idle" | "pending" | "error" | "done";
  has: boolean;
  error?: Error;
}

export type ItemState =
  "idle" | "ready" | "loading" | "empty" | "error" | "unavailable";

// The state of an item from the checks that declare its key. No check means
// this platform can't find it (`UnavailableError` says why).
export function item_state(checks: CheckState[]): ItemState {
  if (checks.length === 0) return "unavailable";
  if (checks.some((check) => check.has)) return "ready";
  if (checks.some((check) => check.status === "pending")) return "loading";
  if (checks.some((check) => check.status === "done")) return "empty";
  if (checks.some((check) => check.status === "error")) return "error";
  return "idle";
}

// Some checks still run while others are in: the item shows what it has, with
// a pending marker.
export function partly_pending(checks: CheckState[]) {
  const pending = checks.filter((check) => check.status === "pending");
  return pending.length > 0 && pending.length < checks.length;
}
