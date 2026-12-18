import * as lookup from "@istrust/lookup";
import type { AnyCheck, Section } from "../sections/section";

// What runs for these sections: the checks every platform runs, in the order
// their findings show (whois before the certificate), then their own.
export const checks = (sections: Section[]): AnyCheck[] => [
  ...Object.values(lookup.checks),
  ...sections.flatMap((section) => section.checks ?? []),
];

// Whether the check writes the key.
export const declares = (check: AnyCheck, key: lookup.Key<unknown>) =>
  Object.values(check.keys).some(({ id }) => id === key.id);
