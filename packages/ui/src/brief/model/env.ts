/* global navigator */
import i18n from "@istrust/i18n";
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
}

// The browser each build of the app is made for.
const BUILDS: Partial<Record<string, string>> = {
  chrome: "Google Chrome",
  edge: "Microsoft Edge",
  firefox: "Firefox",
  "safari-macos": "Safari",
  "safari-ios": "Safari",
};

// The Chromium browsers named by the brand they report.
const BRANDS = ["Google Chrome", "Microsoft Edge", "Opera"];

// The browser the app runs in, where it tells: Brave from `navigator.brave`
// (it may hide its brand), else the brand a Chromium browser reports.
function detect_browser(): string | undefined {
  if ("brave" in navigator) return "Brave";
  // `userAgentData` is Chromium's only, and not yet in TypeScript's types.
  const { userAgentData } = navigator as {
    userAgentData?: { brands: { brand: string }[] };
  };
  return userAgentData?.brands
    .map(({ brand }) => brand)
    .find((brand) => BRANDS.includes(brand));
}

// The browser's name: the one detected, else the one the build is made for,
// else "This browser". The Chrome build runs in any Chromium browser.
export function browser_name(target: string, lang: string): string {
  return detect_browser() ?? BUILDS[target] ?? i18n("This browser", lang);
}
