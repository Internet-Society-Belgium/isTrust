// Non-ISO codes mapped to the ISO code they stand for.
export const ALIASES: Record<string, string> = {
  UK: "GB",
};

// Common English names that aren't ISO 3166-1 names (former, informal, or
// without accents), as registrars write them in RDAP address labels.
export const COMMON_NAMES = new Map([
  ["aland islands", "AX"],
  ["brunei", "BN"],
  ["burma", "MM"],
  ["cape verde", "CV"],
  ["cote d'ivoire", "CI"],
  ["curacao", "CW"],
  ["great britain", "GB"],
  ["ivory coast", "CI"],
  ["macedonia", "MK"],
  ["micronesia", "FM"],
  ["palestine", "PS"],
  ["reunion", "RE"],
  ["russia", "RU"],
  ["saint barthelemy", "BL"],
  ["swaziland", "SZ"],
  ["the netherlands", "NL"],
  ["turkey", "TR"],
  ["turkiye", "TR"],
]);
