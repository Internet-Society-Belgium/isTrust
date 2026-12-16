import * as lookup from "@istrust/lookup";
import type { Check, Finding, Key } from "@istrust/lookup";
import type { Component } from "solid-js";
import type { RowRuleId } from "../../evidence";
import type { UnavailableError } from "../model/env";

export type AnyCheck = Check<Record<string, Key<unknown>>>;

// One row: the findings of one key, and how they read.
export interface Item<F extends Finding<unknown>> {
  // A hook for the E2E tests in tests/e2e-chrome.
  testid: string;
  shows: Key<F>;
  // The rules tested on each finding: the first that fires marks the row.
  rules?: RowRuleId[];
  // eslint-disable-next-line no-unused-vars
  title: (lang: string) => string;
  // The title, when it needs markup.
  Description?: Component<{ lang: string }>;
  // `finding` is the first one, once it has arrived.
  Icon: Component<{ finding?: F }>;
  Content: Component<{ finding: F; index: number; lang: string }>;
}

// An item whose finding type is checked against its key, then forgotten, so
// items of different types fit in one section.
export type AnyItem = Item<Finding<unknown>>;

export const defineItem = <F extends Finding<unknown>>(item: Item<F>) =>
  item as unknown as AnyItem;

// A section shows what the checks every platform runs find, and may bring its
// own `checks`, for what only some platforms have. Where the platform lacks it,
// the section has no check for it and `unavailable` says why.
export interface Section {
  // eslint-disable-next-line no-unused-vars
  title: (lang: string) => string;
  items: AnyItem[];
  checks?: AnyCheck[];
  unavailable?: UnavailableError;
}

// A section for what the platform may lack: given what it needs, it brings the
// check that reads it; given the reason, it has no check and shows the reason.
export function requires<T>(
  section: Section,
  given: T | UnavailableError,
  // eslint-disable-next-line no-unused-vars
  check: (given: T) => AnyCheck,
): Section {
  return given instanceof Error
    ? { ...section, unavailable: given }
    : { ...section, checks: [check(given)] };
}

// What runs for these sections: the checks every platform runs, in the order
// their findings show (whois before the certificate), then their own.
export const checks = (sections: Section[]): AnyCheck[] => [
  ...Object.values(lookup.checks),
  ...sections.flatMap((section) => section.checks ?? []),
];
