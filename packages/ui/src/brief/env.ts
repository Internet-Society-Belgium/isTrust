import type { App } from "@/shell/app";
import type { UnavailableError } from "@/shell/issue/unavailable";
import type * as lookup from "@istrust/lookup";

// What an app may lack is required: it gives it or why not (ADR-0004).
export interface BriefEnv extends lookup.Env {
  lang: string;
  app: App;
  visits: lookup.VisitReader | UnavailableError;
}
