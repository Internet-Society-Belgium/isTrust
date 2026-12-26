import type * as lookup from "@istrust/lookup";
import type { App } from "../../components/issue";

// Why the app lacks something a section shows, translated by the app. The
// link, when there is one, leads to where the user can get it.
export function unavailable_error(description: string, link?: string) {
  const error = new Error(description);
  error.name = "UnavailableError";
  return Object.assign(error, { description, link });
}

export type UnavailableError = ReturnType<typeof unavailable_error>;

// What the app supplies: the user's language, which app it is (for bug
// reports), and what the app can do. What an app may lack (ADR-0004)
// is required: the app gives either it or why it is missing.
export interface BriefEnv extends lookup.Env {
  lang: string;
  app: App;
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

// The browser the build is made for, else the build target itself.
export function browser_name(target: string): string {
  return BUILDS[target] ?? target;
}
