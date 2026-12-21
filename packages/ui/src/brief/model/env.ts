import type * as lookup from "@istrust/lookup";

// Why the app lacks something a section shows, translated by the app. The
// link, when there is one, leads to where the user can get it.
export function unavailable_error(description: string, link?: string) {
  const error = new Error(description);
  error.name = "UnavailableError";
  return Object.assign(error, { description, link });
}

export type UnavailableError = ReturnType<typeof unavailable_error>;

// What the app supplies: the user's language, the base URL for links back to
// the website, and what the app can do. What an app may lack (ADR-0004)
// is required: the app gives either it or why it is missing.
export interface BriefEnv extends lookup.Env {
  lang: string;
  base?: string;
  visits: lookup.VisitReader | UnavailableError;
  // The browser's name, where the app knows it.
  browser?: string;
}

// The Chromium browsers named by the brand they report.
const BRANDS = ["Google Chrome", "Microsoft Edge", "Opera"];

// The browser's name, for the major browsers only: from the build target where
// a build runs in one browser only, Brave from `navigator.brave` (it may hide
// its brand), else the brand a Chromium browser reports. Any other browser,
// such as Vivaldi, has no name.
export function browser_name(
  target: string,
  brands: { brand: string }[] = [],
  brave = false,
): string | undefined {
  if (target === "firefox") return "Firefox";
  if (target.startsWith("safari")) return "Safari";
  if (brave) return "Brave";
  return brands
    .map(({ brand }) => brand)
    .find((brand) => BRANDS.includes(brand));
}
