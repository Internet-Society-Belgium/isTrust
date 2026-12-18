// How one check stands for an item: `idle` while there is no domain to check
// (none asked for, or not a valid one), still running, failed, or done, having
// found data for the item's key or not. `refreshing` found data and runs again
// (a reload). A failure names the check, for the bug report. `verifies` marks a
// check that can verify the owner (the certificate): each value of the item
// shows how it stands (`verification`).
export type CheckState = { verifies?: boolean } & (
  | { status: "idle" | "pending" | "empty" | "found" | "refreshing" }
  | { status: "error"; error: Error; check?: string }
);

// What an item shows, from the checks that declare its key. A ready item has
// `more` while some of them are still pending, except a check that verifies:
// each value already shows it is still being checked.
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
    const more = checks.some(
      (check) =>
        check.verifies !== true &&
        (check.status === "pending" || check.status === "refreshing"),
    );
    return { state: "ready", more };
  }
  if (any("pending")) return { state: "loading" };
  if (any("empty")) return { state: "empty" };
  const failed = checks.find((check) => check.status === "error");
  return failed
    ? { state: "error", error: failed.error, check: failed.check }
    : { state: "idle" };
}

// How far one value about the owner is verified for the current registrant:
// `standing` is what its sources say (`@istrust/rules`). While a CA's
// verification waits for the registration date (`pending`), it is being
// checked. Verified, or `outdated` (only a CA verified it, before the domain's
// registration), it stays so. Otherwise, from the checks that could still
// verify it: while one of them runs, it is being checked; then, if one failed,
// it could not be checked; else it is declared.
export type VerificationState =
  | { status: "verified" | "outdated" | "checking" | "declared" }
  | { status: "failed"; error: Error; check?: string };

export function verification(
  standing: "verified" | "pending" | "outdated" | "declared",
  checks: CheckState[],
): VerificationState {
  if (standing === "pending") return { status: "checking" };
  if (standing !== "declared") return { status: standing };
  const verifying = checks.filter((check) => check.verifies === true);
  if (
    verifying.some(
      (check) =>
        check.status === "pending" ||
        check.status === "refreshing" ||
        check.status === "idle",
    )
  ) {
    return { status: "checking" };
  }
  const failed = verifying.find((check) => check.status === "error");
  return failed
    ? { status: "failed", error: failed.error, check: failed.check }
    : { status: "declared" };
}
