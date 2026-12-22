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

// The browser each build of the app is made for. The Chrome build runs in any
// Chromium browser, such as Google Chrome, Brave or Opera.
const BUILDS: Partial<Record<string, string>> = {
  chrome: "Chrome",
  edge: "Microsoft Edge",
  firefox: "Firefox",
  "safari-macos": "Safari",
  "safari-ios": "Safari",
};

// The user's browser, with the name of the one the build is made for.
export function browser_name(target: string, lang: string): string {
  const name = BUILDS[target];
  return name === undefined
    ? i18n("Your browser", lang)
    : i18n("Your browser (#)", lang, [name]);
}
