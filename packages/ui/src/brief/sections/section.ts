import type { Check, Finding, Key } from "@istrust/lookup";
import type { rules } from "@istrust/rules";
import type { Component } from "solid-js";
import { item_state, type CheckState } from "../../async/state";
import type { RowRuleId } from "../../evidence";
import type { UnavailableError } from "../model/env";

export type AnyCheck = Check<Record<string, Key<unknown>>>;

// The row rules that read the key `K`.
type RulesReading<K extends Key<unknown>> = {
  [R in RowRuleId]: (typeof rules)[R]["reads"]["id"] extends K["id"]
    ? R
    : never;
}[RowRuleId];

// The finding type the key `K` holds.
type FindingOf<K> = K extends Key<infer F> ? F : never;

// One row: the findings of one key, and how they read.
export interface Item<K extends Key<Finding<unknown>>> {
  // A hook for the E2E tests in tests/e2e-chrome.
  testid: string;
  shows: K;
  // The rules tested on each finding: the first that fires marks the row.
  rules?: RulesReading<K>[];
  // The title as plain text: the icon's tooltip, and the text while the item
  // has no findings, unless `Description` gives it with markup.
  // eslint-disable-next-line no-unused-vars
  title: (lang: string) => string;
  // Said as each source's name, the source's own muted in brackets, such as
  // "Your browser (Chrome)".
  // eslint-disable-next-line no-unused-vars
  sourceName?: (lang: string) => string;
  // Said under each source of its findings, such as where their data stays.
  // eslint-disable-next-line no-unused-vars
  sourceNote?: (lang: string) => string;
  // The title, when it needs markup.
  Description?: Component<{ lang: string }>;
  // `finding` is the first one, once it has arrived.
  Icon: Component<{ finding?: FindingOf<K> }>;
  Content: Component<{ finding: FindingOf<K>; index: number; lang: string }>;
}

// An item whose finding type is checked against its key, then forgotten, so
// items of different types fit in one section.
export type AnyItem = Item<Key<Finding<unknown>>>;

export const defineItem = <K extends Key<Finding<unknown>>>(item: Item<K>) =>
  item as unknown as AnyItem;

// A section shows what the checks every app runs find, and may bring its
// own `checks`, for what only some apps have. Where the app lacks it,
// the section has no check for it and `unavailable` says why.
export interface Section {
  // eslint-disable-next-line no-unused-vars
  title: (lang: string) => string;
  items: AnyItem[];
  checks?: AnyCheck[];
  unavailable?: UnavailableError;
}

// A section for what the app may lack: given what it needs, it brings the
// check that reads it; given the reason, it has no check and shows the reason.
// Plain TypeScript, unlike the sections, so the tests reach it.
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

// What keeps an item from showing its data: why the app lacks the section,
// or the failure of its checks.
export interface Cover {
  error: Error;
  check?: string;
}

export function cover(
  section: Section,
  checks: CheckState[],
): Cover | undefined {
  if (section.unavailable) return { error: section.unavailable };
  const state = item_state(checks);
  return state.state === "error" ? state : undefined;
}

// Items next to each other kept from their data by the same error share one
// cover, over the rows `from` to `to`.
export function covers(items: (Cover | undefined)[]) {
  const runs: (Cover & { from: number; to: number })[] = [];
  items.forEach((item, index) => {
    if (item === undefined) return;
    const last = runs.at(-1);
    if (last?.error === item.error && last.to === index - 1) last.to = index;
    else runs.push({ ...item, from: index, to: index });
  });
  return runs;
}
