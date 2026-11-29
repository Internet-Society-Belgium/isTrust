export type RevocationStatus = "good" | "revoked" | "unknown";

export interface RevocationOptions {
  // For the https:// and the http:// attempt together, in milliseconds.
  timeout?: number;
  // Maximum response size, in bytes. Also the most CRL bytes kept in memory.
  maxSize?: number;
}
