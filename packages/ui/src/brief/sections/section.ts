import type { Finding, Key } from "@istrust/lookup";
import type { Component } from "solid-js";
import type { RowRuleId } from "../../evidence";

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

export interface Section {
  // eslint-disable-next-line no-unused-vars
  title: (lang: string) => string;
  items: AnyItem[];
}
