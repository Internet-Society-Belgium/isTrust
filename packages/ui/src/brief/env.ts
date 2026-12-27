import type { App } from "@/shell/app";
import type { UnavailableError } from "@/shell/issue/unavailable";
import type * as lookup from "@istrust/lookup";

export {
  unavailable_error,
  type UnavailableError,
} from "@/shell/issue/unavailable";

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
