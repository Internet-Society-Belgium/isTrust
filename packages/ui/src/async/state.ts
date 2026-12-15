// How one check stands for an item: still running, failed (`error`, or
// `unavailable` when it could not run), or done. `has` is true when it found
// data for the item's key, and `error` is why it failed.
export interface CheckState {
  status: "pending" | "error" | "unavailable" | "done";
  has: boolean;
  error?: Error;
}

export type ItemState =
  "ready" | "loading" | "empty" | "error" | "unavailable" | "not-available";

// The state of an item from the checks that declare its key. No check means
// nothing here can find it.
export function item_state(checks: CheckState[]): ItemState {
  if (checks.length === 0) return "not-available";
  if (checks.some((check) => check.has)) return "ready";
  if (checks.some((check) => check.status === "pending")) return "loading";
  if (checks.some((check) => check.status === "done")) return "empty";
  return checks.some((check) => check.status === "error")
    ? "error"
    : "unavailable";
}

// Some checks still run while others are in: the item shows what it has, with
// a pending marker.
export function partly_pending(checks: CheckState[]) {
  const pending = checks.filter((check) => check.status === "pending");
  return pending.length > 0 && pending.length < checks.length;
}
