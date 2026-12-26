import type { Check, Finding, Key } from "@istrust/lookup";
import type { rules } from "@istrust/rules";
import type { Component } from "solid-js";
import { item_state, type CheckState } from "../../async/state";
import type { RowRuleId } from "../../evidence";
import type { UnavailableError } from "../model/env";

export type AnyCheck = Check<Record<string, Key<unknown>>>;

type RulesReading<K extends Key<unknown>> = {
  [R in RowRuleId]: (typeof rules)[R]["reads"]["id"] extends K["id"]
    ? R
    : never;
}[RowRuleId];

type FindingOf<K> = K extends Key<infer F> ? F : never;

export interface Item<K extends Key<Finding<unknown>>> {
  testid: string;
  shows: K;
  rules?: RulesReading<K>[];
  // eslint-disable-next-line no-unused-vars
  title: (lang: string) => string;
  // eslint-disable-next-line no-unused-vars
  sourceNote?: (lang: string) => string;
  Description?: Component<{ lang: string }>;
  Icon: Component<{ finding?: FindingOf<K> }>;
  Content: Component<{
    finding: FindingOf<K>;
    index: number;
    lang: string;
    now: Date;
  }>;
}

// Checked against its key, then forgotten: items of different types share
// a section.
export type AnyItem = Item<Key<Finding<unknown>>>;

export const defineItem = <K extends Key<Finding<unknown>>>(item: Item<K>) =>
  item as unknown as AnyItem;

export interface Section {
  // eslint-disable-next-line no-unused-vars
  title: (lang: string) => string;
  items: AnyItem[];
  checks?: AnyCheck[];
  unavailable?: UnavailableError;
}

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
