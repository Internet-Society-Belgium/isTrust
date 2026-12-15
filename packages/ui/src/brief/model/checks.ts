import * as lookup from "@istrust/lookup";

export type AnyCheck = lookup.Check<Record<string, lookup.Key<unknown>>>;
export type CheckId = keyof typeof lookup.checks;

// Every check, in the order their findings show: whois before the certificate.
const all: AnyCheck[] = Object.values(lookup.checks);

// Whether the platform has what the check needs.
export function can_run(check: AnyCheck, env: lookup.Env) {
  return check.needs === undefined || env[check.needs] !== undefined;
}

// The checks this platform can run.
export function checks_for(env: lookup.Env) {
  return all.filter((check) => can_run(check, env));
}

export function declares(check: AnyCheck, key: lookup.Key<unknown>) {
  return Object.values(check.keys).some(({ id }) => id === key.id);
}

// Why none of `keys` can be found on this platform, in the app's words. Nothing
// when a check can find one of them.
export function why_unavailable(
  keys: lookup.Key<unknown>[],
  env: lookup.Env,
  reasons: Partial<Record<CheckId, string>> = {},
): string | undefined {
  const checks = all.filter((check) =>
    keys.some((key) => declares(check, key)),
  );
  if (checks.some((check) => can_run(check, env))) return undefined;
  return checks
    .map((check) => reasons[check.id as CheckId])
    .find((reason) => reason !== undefined);
}
