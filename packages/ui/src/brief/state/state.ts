// A failure names its check for the bug report; `refreshing` has data and reloads.
export type CheckState =
  | { status: "idle" | "pending" | "empty" | "found" | "refreshing" }
  | { status: "error"; error: Error; check?: string };

// From the checks that declare the item's key; `more` while some still run.
export type ItemState =
  | { state: "ready"; more: boolean }
  | { state: "error"; error: Error; check?: string }
  | { state: "idle" | "loading" | "empty" | "unavailable" };

// A failure wins over "none found": the failed check might have found some.
export function item_state(checks: CheckState[]): ItemState {
  const any = (status: CheckState["status"]) =>
    checks.some((check) => check.status === status);

  if (checks.length === 0) return { state: "unavailable" };
  if (any("found") || any("refreshing")) {
    return { state: "ready", more: any("pending") || any("refreshing") };
  }
  if (any("pending")) return { state: "loading" };
  const failed = checks.find((check) => check.status === "error");
  if (failed) {
    return { state: "error", error: failed.error, check: failed.check };
  }
  if (any("empty")) return { state: "empty" };
  return { state: "idle" };
}
