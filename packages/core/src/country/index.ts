import type { Finding } from "../type";
import { ALIASES } from "./aliases";
import { EXTRA_CODES, EXTRA_NAMES } from "./extra_codes";
import { NAME_TO_CODE } from "./names";

export type CountryRole = "office" | "incorporated";

// A country finding: its roles are listed under meta.role.
export type CountryFinding = Finding<string> & {
  meta?: { role?: CountryRole[] };
};

// Every accepted spelling, lowercase: codes, names, alpha-3 codes, aliases and
// extras. NAME_TO_CODE holds the ISO 3166-1 codes (its values) and names.
const LOOKUP = new Map<string, string>([
  ...[...new Set(NAME_TO_CODE.values())].map(
    (c) => [c.toLowerCase(), c] as const,
  ),
  ...EXTRA_CODES.map((c) => [c.toLowerCase(), c] as const),
  ...Object.entries(ALIASES).map(([k, v]) => [k.toLowerCase(), v] as const),
  ...NAME_TO_CODE,
  ...EXTRA_NAMES,
]);

// Returns an ISO alpha-2 code, or undefined for anything else
// (REDACTED, ZZ, EU, A1, empty, ...).
export function normalize_country(value: string | undefined) {
  if (value === undefined) return;

  return LOOKUP.get(value.trim().toLowerCase());
}
