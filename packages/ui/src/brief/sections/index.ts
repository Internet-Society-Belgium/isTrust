import type { BriefEnv } from "../model/env";
import { domain } from "./domain";
import { owner } from "./owner";
import type { Section } from "./section";
import { visit } from "./visit";

// The sections of a brief, in order, built from what the app has. A new
// one only needs its file and its place here.
export const sections = (env: BriefEnv): Section[] => [
  owner,
  domain,
  visit(env.visits, env.lang, env.browser),
];
