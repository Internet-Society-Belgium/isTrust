import * as lookup from "@istrust/lookup";
import { JSX, useContext } from "solid-js";
import { Slot } from "../async";
import { EnvContext, EvidenceSource } from "../evidence";
import { List } from "../kit/list";
import type { Brief } from "./create";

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

// The findings of one key, each with its sources. `testid` is a hook for the
// E2E tests in tests/e2e-chrome.
export function SectionItem<F extends lookup.Finding<unknown>>(props: {
  testid: string;
  brief: Brief;
  shows: lookup.Key<F>;
  title: string;
  // The title, when it needs markup.
  description?: JSX.Element;
  prefix: JSX.Element;
  // eslint-disable-next-line no-unused-vars
  children: (finding: F, index: number) => JSX.Element;
}) {
  const env = useContext(EnvContext);

  return (
    <div data-testid={props.testid} class="relative flex items-center gap-2">
      <div title={props.title}>{props.prefix}</div>
      <Slot
        base={env.base}
        lang={env.lang}
        description={props.description ?? props.title}
        checks={props.brief.states(props.shows)}
      >
        <List
          each={props.brief.arrived().get(props.shows)}
          suffix={(finding) => (
            <EvidenceSource
              finding={finding}
              owner={props.shows.subject === "owner"}
            />
          )}
        >
          {(finding, index) => <>{props.children(finding, index)}</>}
        </List>
      </Slot>
    </div>
  );
}
