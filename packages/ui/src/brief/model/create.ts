import { Accessor } from "solid-js";
import { sections } from "../sections";
import { checks } from "./checks";
import type { BriefEnv } from "./env";
import { run_checks } from "./run";

export type BriefModel = ReturnType<typeof createBrief>;

// The model of a brief: what it shows for this platform, and the checks that
// run for it.
export function createBrief(
  query: Accessor<string | undefined>,
  env: BriefEnv,
) {
  const shown = sections(env);
  return { ...run_checks(query, env, checks(shown)), env, sections: shown };
}
