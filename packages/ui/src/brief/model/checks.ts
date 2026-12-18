import * as lookup from "@istrust/lookup";
import type { AnyCheck, Section } from "../sections/section";

// What runs for these sections: the checks every platform runs, then their own.
// Their findings show in the order the checks resolve.
export const checks = (sections: Section[]): AnyCheck[] => [
  ...Object.values(lookup.checks),
  ...sections.flatMap((section) => section.checks ?? []),
];
