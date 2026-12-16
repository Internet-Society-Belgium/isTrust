import type { Translated } from "@istrust/i18n";
import type * as lookup from "@istrust/lookup";

// Why the platform lacks something a check needs. The description is a
// translation key, not a translated text: the section translates it each time
// it draws, so it follows the user's language. The link, when there is one,
// leads to where the user can get it.
export function unavailable_error(description: Translated, link?: string) {
  const error = new Error(description);
  error.name = "UnavailableError";
  return Object.assign(error, { description, link });
}

export type UnavailableError = ReturnType<typeof unavailable_error>;

// What the app supplies: the user's language, the base URL for links back to
// the website, and what the platform can do. What a platform may lack (ADR-0004)
// is required: the app gives either it or why it is missing.
export interface BriefEnv extends Omit<lookup.Env, "visits"> {
  lang: string;
  base?: string;
  visits: NonNullable<lookup.Env["visits"]> | UnavailableError;
}

// What the checks get: only what the platform has.
export function lookup_env(env: BriefEnv): lookup.Env {
  return {
    cache: env.cache,
    canBypassCORS: env.canBypassCORS,
    visits: env.visits instanceof Error ? undefined : env.visits,
  };
}
