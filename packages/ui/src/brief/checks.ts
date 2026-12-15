import * as lookup from "@istrust/lookup";

type AnyCheck = lookup.Check<Record<string, lookup.Key<unknown>>>;

// The checks this platform can run, in the order their findings show: whois
// before the certificate. History needs a browser that gives the visits.
export function checks_for(env: lookup.Env): AnyCheck[] {
  return Object.values(lookup.checks).filter(
    (check) =>
      check.id !== lookup.checks.history.id || env.visits !== undefined,
  );
}

export function declares(check: AnyCheck, key: lookup.Key<unknown>) {
  return Object.values(check.keys).some(({ id }) => id === key.id);
}

// `next`, with each finding that did not change replaced by the previous
// object. `For` compares by reference: a row whose finding is the same is not
// drawn again (and its open popover not closed) when another check resolves.
export function keep(previous: lookup.Findings, next: lookup.Findings) {
  return lookup.findings(
    ...next.entries().map(([key, values]): [typeof key, unknown[]] => {
      const known = new Map(
        previous.get(key).map((value) => [JSON.stringify(value), value]),
      );
      return [
        key,
        values.map((value) => known.get(JSON.stringify(value)) ?? value),
      ];
    }),
  );
}
