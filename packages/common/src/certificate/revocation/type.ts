export interface RevocationStatus {
  status: "good" | "revoked" | "unknown";
}

export interface RevocationOptions {
  // Per request, in milliseconds.
  timeout?: number;
  // Maximum response size, in bytes. Also the most CRL bytes kept in memory.
  maxSize?: number;
}
