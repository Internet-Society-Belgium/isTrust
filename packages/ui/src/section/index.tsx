import * as lookup from "@istrust/lookup";
import { JSX } from "solid-js";
import { Slot } from "../async";
import { List } from "../kit/list";

export function Section(props: {
  title: string;
  children: JSX.Element;
  suffix?: JSX.Element;
}) {
  return (
    <>
      <div class="align-center flex w-full items-center text-center">
        <div class="border-border w-full border-t border-solid" />
        <div class="mx-3 flex font-medium whitespace-nowrap">
          <span class="text-sm">{props.title}</span>
        </div>
        <div class="border-border w-full border-t border-solid" />
      </div>

      <div class="relative">
        {props.children}

        {props.suffix}
      </div>
    </>
  );
}

// `testid` is a hook for the E2E tests in tests/e2e-chrome. The `data-state`
// markers come from `Slot` (async/), and not-available from
// SectionItemNotAvailable.
export function SectionItem<T>(props: {
  testid?: string;
  base?: string;
  lang: string;
  title: string;
  description: JSX.Element;
  findings?: lookup.Finding<T> | lookup.Finding<T>[];
  prefix: JSX.Element;
  // eslint-disable-next-line no-unused-vars
  children: (item: lookup.Finding<T>, index: number) => JSX.Element;
  // eslint-disable-next-line no-unused-vars
  suffix?: (item: lookup.Finding<T>) => JSX.Element;
}) {
  const toArray = (data: lookup.Finding<T> | lookup.Finding<T>[]) => {
    if (Array.isArray(data)) {
      return data;
    }

    return [data];
  };

  return (
    <div data-testid={props.testid} class="relative flex items-center gap-2">
      <div title={props.title}>{props.prefix}</div>
      <Slot
        base={props.base}
        lang={props.lang}
        description={props.description}
        value={
          props.findings === undefined ? undefined : toArray(props.findings)
        }
      >
        {(findings) => (
          <List each={findings} suffix={props.suffix}>
            {(item, index) => <>{props.children(item, index)}</>}
          </List>
        )}
      </Slot>
    </div>
  );
}

export function SectionItemNotAvailable(props: {
  testid?: string;
  title: string;
  prefix: JSX.Element;
}) {
  return (
    <div
      data-testid={props.testid}
      data-state="not-available"
      class="relative flex items-center gap-2"
    >
      <div title={props.title}>{props.prefix}</div>

      <p class="text-muted">{props.title}</p>
    </div>
  );
}
