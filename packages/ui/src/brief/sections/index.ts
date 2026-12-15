import { domain } from "./domain";
import { owner } from "./owner";
import type { Section } from "./section";
import { visit } from "./visit";

// The sections of a brief, in order. A new one only needs its file and its
// place here.
export const sections: Section[] = [owner, domain, visit];
