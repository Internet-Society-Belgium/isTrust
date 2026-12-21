import type * as lookup from "@istrust/lookup";

// How the user can get what the app lacks: a link to where it is, or what
// the app does on a click, such as asking the browser for a permission.
export type Remedy = { link: string } | { action: () => void };

// Why the app lacks something a section shows, translated by the app, and
// how to get it, when there is a way.
export function unavailable_error(description: string, remedy?: Remedy) {
  const error = new Error(description);
  error.name = "UnavailableError";
  return Object.assign(error, { description, remedy });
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
