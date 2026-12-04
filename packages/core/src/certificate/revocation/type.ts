// CRLReason names by code, RFC 5280 section 5.3.1. Code 7 is unused.
const REVOCATION_REASONS = [
  "unspecified",
  "keyCompromise",
  "cACompromise",
  "affiliationChanged",
  "superseded",
  "cessationOfOperation",
  "certificateHold",
  "unspecified",
  "removeFromCRL",
  "privilegeWithdrawn",
  "aACompromise",
] as const;

export type RevocationReason = (typeof REVOCATION_REASONS)[number];

// A missing or unknown code means unspecified (RFC 5280 section 5.3.1).
export function revocation_reason(code: number | null | undefined) {
  return REVOCATION_REASONS[code ?? 0] ?? "unspecified";
}

export function is_revocation_reason(
  value: unknown,
): value is RevocationReason {
  return REVOCATION_REASONS.some((reason) => reason === value);
}

export interface Revocation {
  reason: RevocationReason;
  // ISO 8601, the date the thesis alerts on. From a CRL: the invalidity date
  // when the CA gives one, else the revocation date. From Certspotter: always
  // the revocation date, and absent when Certspotter doesn't give it.
  date?: string;
}

export type RevocationStatus =
  { status: "good" | "unknown" } | ({ status: "revoked" } & Revocation);

export interface RevocationOptions {
  // For the https:// and the http:// attempt together, in milliseconds.
  timeout?: number;
  // Maximum response size, in bytes. Also the most CRL bytes kept in memory.
  maxSize?: number;
}
