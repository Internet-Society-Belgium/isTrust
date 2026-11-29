import { ALIASES } from "./aliases";
import { EXTRA_CODES, EXTRA_NAMES } from "./extra_codes";
import { ISO_3166_ALPHA_2 } from "./iso3166";
import { NAME_TO_CODE } from "./names";

const CODES = new Set([...ISO_3166_ALPHA_2, ...EXTRA_CODES]);

// Returns an ISO alpha-2 code, or undefined for anything else
// (REDACTED, ZZ, EU, A1, empty, ...).
export function normalize_country(value: string | undefined) {
  if (value === undefined) return;

  const trimmed = value.trim();
  if (trimmed === "") return;

  const upper = trimmed.toUpperCase();
  const code = ALIASES[upper] ?? upper;
  if (CODES.has(code)) return code;

  const name = trimmed.toLowerCase();
  return NAME_TO_CODE.get(name) ?? EXTRA_NAMES.get(name);
}
