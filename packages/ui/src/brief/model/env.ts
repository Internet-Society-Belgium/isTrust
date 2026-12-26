import type * as lookup from "@istrust/lookup";
import type { App } from "../../components/issue";

export function unavailable_error(description: string, link?: string) {
  const error = new Error(description);
  error.name = "UnavailableError";
  return Object.assign(error, { description, link });
}

export type UnavailableError = ReturnType<typeof unavailable_error>;

// What an app may lack is required: it gives it or why not (ADR-0004).
export interface BriefEnv extends lookup.Env {
  lang: string;
  app: App;
  visits: lookup.VisitReader | UnavailableError;
}

// The Chrome build runs in any Chromium browser.
const BUILDS: Partial<Record<string, string>> = {
  chrome: "Chrome",
  edge: "Microsoft Edge",
  firefox: "Firefox",
  "safari-macos": "Safari",
  "safari-ios": "Safari",
};

export function browser_name(target: string): string {
  return BUILDS[target] ?? target;
}
