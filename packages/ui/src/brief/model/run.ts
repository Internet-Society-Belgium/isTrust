import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { Accessor, createMemo, createResource } from "solid-js";
import type { CheckState, ItemState } from "../../async";
import type { AnyCheck } from "../sections/section";

// Logs a failure where it is caught, and passes it on.
const logged = (error: unknown) => {
  console.error(error);
  throw error;
};

// Keeps the items of `prev` still in `now`, in their order, and puts the new
// ones after them.
export const by_arrival = <T>(prev: T[], now: T[]): T[] => [
  ...prev.filter((item) => now.includes(item)),
  ...now.filter((item) => !prev.includes(item)),
];

// Runs `all` on the query's domain: one resource per check, all started once
// the domain is known. Nothing waits for another check (ADR-0002), so this
// never reads a resource in a way that suspends. Plain TypeScript, unlike the
// sections, so the tests reach it with checks of their own.
export function run_checks(
  query: Accessor<string | undefined>,
  env: lookup.Env,
  all: AnyCheck[],
) {
  // Each domain keeps the query it was found for, to tell a reload (same
  // query) from another domain (new query).
  const [domain, { refetch }] = createResource(query, async (text) => ({
    query: text,
    names: await lookup.get_domain(text, env.cache).catch(logged),
  }));
  // The names the brief is about: the last ones while the same query loads
  // again, so what was found stays on screen during a reload. None while
  // another query loads, so nothing of the last domain shows, and none after
  // an error. (`latest` suspends before the first value and throws after an
  // error. After an error it is `undefined` while the next query loads.)
  const names = () => {
    if (domain.state !== "ready" && domain.state !== "refreshing") {
      return undefined;
    }
    const latest = domain.latest as typeof domain.latest | undefined;
    if (latest === undefined || latest.query !== query()) return undefined;
    return latest.names;
  };
  // The date the rules are tested against: one for the whole brief, taken
  // each time it is about another domain or reloaded.
  const now = createMemo(() => (names(), new Date()));

  const runs = all.map((check) => {
    const [data] = createResource(names, async (current) => {
      const name = current[check.scope];
      return { name, found: await check.run(name, env).catch(logged) };
    });
    // What the check found for the names the brief is about, kept while it
    // runs again for them. Reads the value only once the run has ended well,
    // so it never suspends or throws.
    const run = createMemo<
      { name: string; found: lookup.Findings } | undefined
    >((prev) => {
      const name = names()?.[check.scope];
      if (name === undefined) return undefined;
      if (data.state === "ready") {
        const value = data();
        return value.name === name ? value : undefined;
      }
      if (data.state === "refreshing" && prev?.name === name) return prev;
      return undefined;
    });
    const found = () => run()?.found;
    const state = (key: lookup.Key<unknown>): CheckState => {
      if (names() === undefined) {
        return { status: domain.loading ? "pending" : "idle" };
      }
      if (data.state === "errored") {
        return { status: "error", error: data.error as Error, check: check.id };
      }
      const resolved = found();
      if (resolved === undefined) return { status: "pending" };
      const running = domain.loading || data.loading;
      if (!resolved.has(key)) return { status: running ? "pending" : "empty" };
      return { status: running ? "refreshing" : "found" };
    };
    return { check, found, state };
  });

  // The runs that declare each key.
  const declaring = new Map<string, typeof runs>();
  for (const run of runs) {
    for (const { id } of Object.values(run.check.keys)) {
      declaring.set(id, [...(declaring.get(id) ?? []), run]);
    }
  }

  // The runs that have resolved, in the order they did: a later check's values
  // follow the ones on screen instead of taking their rows (ADR-0002).
  const resolved = createMemo<typeof runs>(
    (prev) =>
      by_arrival(
        prev,
        runs.filter((run) => run.found() !== undefined),
      ),
    [],
  );
  // The findings of every check that has resolved, merged.
  const arrived = createMemo(() =>
    lookup.merge(...resolved().map((run) => run.found() as lookup.Findings)),
  );

  // What the rules are tested against: the brief's date, and the domain's
  // registration, `pending` while a check that declares it still runs. Read
  // where it is used, like `item`, so it never runs before a check resolves.
  const context = (): rules.Context => {
    const registered = rules.registration(arrived());
    if (registered !== undefined) return { now: now(), registered };
    const key = lookup.keys.domain.registration;
    const running = (declaring.get(key.id) ?? []).some(
      (run) => run.state(key).status === "pending",
    );
    return running ? { now: now(), registered: "pending" } : { now: now() };
  };

  // How the domain stands, for the header: as an item, with the names as its
  // data. A reload keeps them on screen while they load again (`more`).
  const domain_state = (): ItemState => {
    if (domain.state === "errored") {
      return { state: "error", error: domain.error as Error, check: "domain" };
    }
    if (names() !== undefined) return { state: "ready", more: domain.loading };
    return { state: domain.loading ? "loading" : "idle" };
  };

  return {
    domain_state,
    names,
    now,
    context,
    runs,
    arrived,
    // One item's view: the findings of its key, and how each check that
    // declares the key stands. Read it where it is used, to stay reactive.
    item: <F>(key: lookup.Key<F>) => ({
      get findings() {
        return arrived().get(key);
      },
      get checks() {
        return (declaring.get(key.id) ?? []).map((run) => run.state(key));
      },
    }),
    // Runs every check again for the same query. `force` also marks the
    // cached lists out of date, so they download again.
    reload: ({ force = false } = {}) => {
      if (!force) {
        void refetch();
        return;
      }
      // A list that fails to expire refreshes later: reload anyway.
      void lookup
        .expire_cache(env.cache)
        .catch(console.error)
        .then(() => refetch());
    },
  };
}
