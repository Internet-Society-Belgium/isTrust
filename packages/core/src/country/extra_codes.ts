// XK (Kosovo) is not ISO 3166-1, but RDAP, certificates and the .be API use it.
// Accepted on purpose so Kosovar owners are not dropped.
export const EXTRA_CODES = ["XK"];

// Names for EXTRA_CODES, which the ISO name list doesn't have.
export const EXTRA_NAMES = new Map([["kosovo", "XK"]]);
