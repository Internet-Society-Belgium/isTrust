import * as lookup from "@istrust/lookup";

export type AnyCheck = lookup.Check<Record<string, lookup.Key<unknown>>>;

// Every check, in the order their findings show: whois before the certificate.
const all: AnyCheck[] = Object.values(lookup.checks);

// Why the check can't run on this platform. Nothing when it can.
function missing(check: AnyCheck, env: lookup.Env) {
  const need = check.needs === undefined ? undefined : env[check.needs];
  return typeof need === "string" ? need : undefined;
}

// The checks this platform can run.
export function checks_for(env: lookup.Env) {
  return all.filter((check) => missing(check, env) === undefined);
}

export function declares(check: AnyCheck, key: lookup.Key<unknown>) {
  return Object.values(check.keys).some(({ id }) => id === key.id);
}

// Why none of `keys` can be found on this platform. Nothing when a check can
// find one of them.
export function why_unavailable(keys: lookup.Key<unknown>[], env: lookup.Env) {
  const reasons = all
    .filter((check) => keys.some((key) => declares(check, key)))
    .map((check) => missing(check, env));
  return reasons.includes(undefined) ? undefined : reasons.at(0);
}
