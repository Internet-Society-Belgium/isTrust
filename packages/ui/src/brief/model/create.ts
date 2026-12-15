import * as lookup from "@istrust/lookup";
import { Accessor, createMemo, createResource } from "solid-js";
import type { CheckState } from "../../async/state";
import { checks_for, declares, why_unavailable, type CheckId } from "./checks";
import { keep } from "./keep";

// What the app supplies: the user's language, the base URL for links back to
// the website, and what the platform can do.
export interface BriefEnv extends lookup.Env {
  lang: string;
  base?: string;
  // Why a check can't run on this platform, for the user.
  unavailable?: Partial<Record<CheckId, string>>;
}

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
  // A resource keeps its last value while it loads the next one: `latest` is
  // only right in the "ready" state.
  const current = () => (domain.state === "ready" ? domain.latest : undefined);

  const runs = checks_for(env).map((check) => {
    const [data] = createResource(current, (names) =>
      check.run(names[check.scope], env),
    );
    const found = () =>
      current() !== undefined && data.state === "ready"
        ? data.latest
        : undefined;
    const state = (key: lookup.Key<unknown>): CheckState => {
      if (current() === undefined) return { status: "unavailable", has: false };
      if (data.state === "errored") {
        return { status: "error", has: false, error: data.error as Error };
      }
      const resolved = found();
      return resolved === undefined
        ? { status: "pending", has: false }
        : { status: "done", has: resolved.has(key) };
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
    runs,
    // The findings of every check that has resolved, merged.
    arrived,
    // How each check that declares the key stands.
    states: (key: lookup.Key<unknown>) =>
      runs
        .filter((run) => declares(run.check, key))
        .map((run) => run.state(key)),
    // Why this platform can't find any of the keys, if so.
    why_unavailable: (keys: lookup.Key<unknown>[]) =>
      why_unavailable(keys, env, env.unavailable),
    // Runs every check again for the same query.
    reload: () => void refetch(),
  };
}
