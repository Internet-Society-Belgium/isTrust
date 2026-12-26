import type { AnyCheck } from "@/brief/sections/section";
import type { CheckState, ItemState } from "@/brief/state";
import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { Accessor, createMemo, createResource } from "solid-js";

const logged = (error: unknown) => {
  console.error(error);
  throw error;
};

export const by_arrival = <T>(prev: T[], now: T[]): T[] => [
  ...prev.filter((item) => now.includes(item)),
  ...now.filter((item) => !prev.includes(item)),
];

// Nothing waits for another check (ADR-0002).
export function run_checks(
  query: Accessor<string | undefined>,
  env: lookup.Env,
  all: AnyCheck[],
) {
  // The query tells a reload (same query) from another domain.
  const [domain, { refetch }] = createResource(query, async (text) => ({
    query: text,
    names: await lookup.get_domain(text, env.cache).catch(logged),
  }));
  // `latest` suspends before the first value and throws after an error.
  const names = () => {
    if (domain.state !== "ready" && domain.state !== "refreshing") {
      return undefined;
    }
    const latest = domain.latest as typeof domain.latest | undefined;
    if (latest === undefined || latest.query !== query()) return undefined;
    return latest.names;
  };
  const now = createMemo(() => (names(), new Date()));

  const runs = all.map((check) => {
    const [data] = createResource(names, async (current) => {
      const name = current[check.scope];
      return { name, found: await check.run(name, env).catch(logged) };
    });
    // Read only once the run ended well: it never suspends or throws.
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

  const declaring = new Map<string, typeof runs>();
  for (const run of runs) {
    for (const { id } of Object.values(run.check.keys)) {
      declaring.set(id, [...(declaring.get(id) ?? []), run]);
    }
  }

  // In resolve order: a later check's rows follow those on screen (ADR-0002).
  const resolved = createMemo<typeof runs>(
    (prev) =>
      by_arrival(
        prev,
        runs.filter((run) => run.found() !== undefined),
      ),
    [],
  );
  const arrived = createMemo(() =>
    lookup.merge(...resolved().map((run) => run.found() as lookup.Findings)),
  );

  // Read where used, like `item`: it never runs before a check resolves.
  const context = (): rules.Context => {
    const registered = rules.registration(arrived());
    if (registered !== undefined) return { now: now(), registered };
    const key = lookup.keys.domain.registration;
    const running = (declaring.get(key.id) ?? []).some(
      (run) => run.state(key).status === "pending",
    );
    return running ? { now: now(), registered: "pending" } : { now: now() };
  };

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
    // Read where used, to stay reactive.
    item: <F>(key: lookup.Key<F>) => ({
      get findings() {
        return arrived().get(key);
      },
      get checks() {
        return (declaring.get(key.id) ?? []).map((run) => run.state(key));
      },
    }),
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
