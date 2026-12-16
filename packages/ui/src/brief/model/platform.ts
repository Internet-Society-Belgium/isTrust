import * as lookup from "@istrust/lookup";

// Why the platform lacks something a check needs, translated by the app. The
// link, when there is one, leads to where the user can get it.
export function unavailable_error(description: string, link?: string) {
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

export type AnyCheck = lookup.Check<Record<string, lookup.Key<unknown>>>;

// Every check, in the order their findings show: whois before the certificate.
const all: AnyCheck[] = Object.values(lookup.checks);

// Why the platform can't run the check. Nothing when it can.
function missing(check: AnyCheck, env: BriefEnv) {
  const need = check.needs === undefined ? undefined : env[check.needs];
  return need instanceof Error ? need : undefined;
}

// What this platform runs: the checks it has what they need for, and the env
// they get, which holds only what the platform has, never why it lacks the rest.
export function platform(env: BriefEnv) {
  const checks_env: lookup.Env = {
    cache: env.cache,
    canBypassCORS: env.canBypassCORS,
    visits: env.visits instanceof Error ? undefined : env.visits,
  };
  return {
    checks: all.filter((check) => missing(check, env) === undefined),
    env: checks_env,
  };
}

export function declares(check: AnyCheck, key: lookup.Key<unknown>) {
  return Object.values(check.keys).some(({ id }) => id === key.id);
}

// Why none of the `checks` this platform runs finds any of `keys`: the reason
// the app gave for what the other checks need. Nothing when one of them can.
export function unavailable(
  keys: lookup.Key<unknown>[],
  checks: AnyCheck[],
  env: BriefEnv,
): UnavailableError | undefined {
  const finds = (check: AnyCheck) => keys.some((key) => declares(check, key));
  if (checks.some(finds)) return undefined;
  return all
    .filter(finds)
    .map((check) => missing(check, env))
    .find((reason) => reason !== undefined);
}
