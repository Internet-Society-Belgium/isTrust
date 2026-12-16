import type { BriefEnv } from "../model/env";
import { domain } from "./domain";
import { owner } from "./owner";
import type { Section } from "./section";
import { visit } from "./visit";

export { checks } from "./section";

// The sections of a brief, in order, built from what the platform has. A new
// one only needs its file and its place here.
export const sections = (env: BriefEnv): Section[] => [
  owner,
  domain,
  visit(env.visits),
];
