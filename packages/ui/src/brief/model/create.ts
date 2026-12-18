import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { Accessor, createMemo, createResource } from "solid-js";
import type { CheckState } from "../../async";
import { sections } from "../sections";
import { checks } from "./checks";
import type { BriefEnv } from "./env";

export type BriefModel = ReturnType<typeof createBrief>;

// The model of a brief: one resource per check, all started once the query's
// domain is known. Nothing waits for another check (ADR-0002), so this never
// reads a resource in a way that suspends.
export function createBrief(
  query: Accessor<string | undefined>,
  env: BriefEnv,
) {
  const [domain, { refetch }] = createResource(query, (text) =>
    lookup.get_domain(text, env.cache),
  );
  // The names the brief is about: the last ones while the next load, so what
  // was found stays on screen during a reload. None after an error. (`latest`
  // suspends before the first value and throws after an error.)
  const names = () =>
    domain.state === "ready" || domain.state === "refreshing"
      ? domain.latest
      : undefined;
  // The date the rules are tested against: one for the whole brief, taken
  // each time it is about another domain or reloaded.
  const now = createMemo(() => (names(), new Date()));

  const shown = sections(env);
  const runs = checks(shown).map((check) => {
    const [data] = createResource(names, async (current) => {
      const name = current[check.scope];
      return { name, found: await check.run(name, env) };
    });
    // What the check found for the names the brief is about, kept while it
    // runs again for them. `latest` suspends before the first value and throws
    // after an error: it is only read once the check has resolved.
    const found = () => {
      const current = names();
      if (current === undefined) return undefined;
      if (data.state !== "ready" && data.state !== "refreshing") {
        return undefined;
      }
      const latest = data.latest;
      return latest.name === current[check.scope] ? latest.found : undefined;
    };
    // How the check stands for the key, marked when it can verify the owner.
    const state = (key: lookup.Key<unknown>): CheckState => ({
      ...status(key),
      verifies: check.verifies,
    });
    const status = (key: lookup.Key<unknown>): CheckState => {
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

  // The runs that declare each key, known once the sections are.
  const declaring = new Map<string, typeof runs>();
  for (const run of runs) {
    for (const { id } of Object.values(run.check.keys)) {
      declaring.set(id, [...(declaring.get(id) ?? []), run]);
    }
  }

  // The findings of every check that has resolved, merged.
  const arrived = createMemo(() =>
    lookup.merge(...runs.map((run) => run.found()).filter((found) => !!found)),
  );
  const states = (key: lookup.Key<unknown>) =>
    (declaring.get(key.id) ?? []).map((run) => run.state(key));

  return {
    env,
    domain,
    now,
    // When the domain was registered (ADR-0002): `pending` while no check has
    // said yet. A reload keeps the date it had.
    registered: createMemo(() =>
      states(lookup.keys.domain.registration).some(
        ({ status }) => status === "pending",
      )
        ? ("pending" as const)
        : rules.registration(arrived()),
    ),
    // What the brief shows, for what this platform has.
    sections: shown,
    runs,
    arrived,
    // How each check that declares the key stands.
    states,
    // Runs every check again for the same query.
    reload: () => void refetch(),
  };
}
