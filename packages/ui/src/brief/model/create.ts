import type { BriefEnv } from "@/brief/env";
import { sections } from "@/brief/sections";
import { Accessor } from "solid-js";
import { checks } from "./checks";
import { run_checks } from "./run";

export type BriefModel = ReturnType<typeof createBrief>;

// The model of a brief: what it shows for this app, and the checks that
// run for it.
export function createBrief(
  query: Accessor<string | undefined>,
  env: BriefEnv,
) {
  const shown = sections(env);
  return { ...run_checks(query, env, checks(shown)), env, sections: shown };
}
