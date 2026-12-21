import type { ItemState } from "../../async/state";

// Which shield the DNSSEC item draws. The icons live in `domain.tsx`.
export type Shield = "unknown" | "protected" | "unprotected" | "unanswered";

// A plain shield until the checks are done; a question mark if they finished
// without an answer.
export function shield(
  protection: boolean | undefined,
  state: ItemState["state"],
): Shield {
  if (protection === true) return "protected";
  if (protection === false) return "unprotected";
  if (state === "empty" || state === "error") return "unanswered";
  return "unknown";
}
