import * as lookup from "@istrust/lookup";
import { Accessor, createMemo, createResource } from "solid-js";
import type { CheckState } from "../../async";
import { checks, sections } from "../sections";
import type { AnyCheck } from "../sections/section";
import type { BriefEnv } from "./env";
import { keep } from "./keep";

export type BriefModel = ReturnType<typeof createBrief>;

function declares(check: AnyCheck, key: lookup.Key<unknown>) {
  return Object.values(check.keys).some(({ id }) => id === key.id);
}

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
  // A resource keeps its last value while it loads the next one: `latest` is
  // only right in the "ready" state.
  const current = () => (domain.state === "ready" ? domain.latest : undefined);

  const shown = sections(env);
  const runs = checks(shown).map((check) => {
    const [data] = createResource(current, (names) =>
      check.run(names[check.scope], env),
    );
    const found = () =>
      current() !== undefined && data.state === "ready"
        ? data.latest
        : undefined;
    const state = (key: lookup.Key<unknown>): CheckState => {
      if (domain.loading) return { status: "pending" };
      if (current() === undefined) return { status: "idle" };
      if (data.state === "errored") {
        return { status: "error", error: data.error as Error };
      }
      const resolved = found();
      return resolved === undefined
        ? { status: "pending" }
        : { status: resolved.has(key) ? "found" : "empty" };
    };
    return { check, found, state };
  });

  const arrived = createMemo<lookup.Findings>(
    (previous) =>
      keep(
        previous,
        lookup.merge(
          ...runs.map((run) => run.found()).filter((found) => !!found),
        ),
      ),
    lookup.findings(),
  );

  return {
    env,
    domain,
    // What the brief shows, for what this platform has.
    sections: shown,
    runs,
    // The findings of every check that has resolved, merged.
    arrived,
    // How each check that declares the key stands.
    states: (key: lookup.Key<unknown>) =>
      runs
        .filter((run) => declares(run.check, key))
        .map((run) => run.state(key)),
    // Runs every check again for the same query.
    reload: () => void refetch(),
  };
}
