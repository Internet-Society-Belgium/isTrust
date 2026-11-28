export interface RevocationStatus {
  status: "good" | "revoked" | "unknown";
  // RFC 5280 CRLReason code, when the CRL entry has one.
  reason?: number;
  // ISO 8601 invalidity date if the CRL entry has one, else revocation date.
  date?: string;
}

export interface RevocationOptions {
  // Per request, in milliseconds.
  timeout?: number;
  // Maximum response size, in bytes.
  maxSize?: number;
}
