import * as lookup from "@istrust/lookup";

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

// Whether no check this platform can run finds any of `keys`.
export function unavailable(keys: lookup.Key<unknown>[], env: lookup.Env) {
  return !checks_for(env).some((check) =>
    keys.some((key) => declares(check, key)),
  );
}
