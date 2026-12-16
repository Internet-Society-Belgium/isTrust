import * as lookup from "@istrust/lookup";
import { lookup_env, type BriefEnv, type UnavailableError } from "./env";

export type AnyCheck = lookup.Check<Record<string, lookup.Key<unknown>>>;

// Every check, in the order their findings show: whois before the certificate.
const all: AnyCheck[] = Object.values(lookup.checks);

// Whether the platform lacks what the check needs.
function missing(check: AnyCheck, env: lookup.Env) {
  return check.needs !== undefined && env[check.needs] === undefined;
}

// The checks this platform can run.
export function checks_for(env: lookup.Env) {
  return all.filter((check) => !missing(check, env));
}

export function declares(check: AnyCheck, key: lookup.Key<unknown>) {
  return Object.values(check.keys).some(({ id }) => id === key.id);
}

// Why no check this platform can run finds any of `keys`: the reason the app
// gave for what those checks need. Nothing when some check can find one.
export function unavailable(
  keys: lookup.Key<unknown>[],
  env: BriefEnv,
): UnavailableError | undefined {
  const finds = (check: AnyCheck) => keys.some((key) => declares(check, key));
  if (checks_for(lookup_env(env)).some(finds)) return undefined;
  return all
    .filter(finds)
    .map((check) => (check.needs === undefined ? undefined : env[check.needs]))
    .find((need) => need instanceof Error);
}
