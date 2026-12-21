import i18n from "@istrust/i18n";
import {
  createComputed,
  ErrorBoundary,
  JSX,
  Match,
  Show,
  Switch,
} from "solid-js";
import { Issue } from "../kit/issue";
import { Spinner } from "../kit/spinner";
import { CheckState, item_state, ItemState } from "./state";

export type { CheckState } from "./state";

// The `data-state` markers (idle, loading, error, empty, ready, unavailable)
// are hooks for the E2E tests in tests/e2e-chrome: they don't
// depend on the language, unlike the text. They are set in this folder only
// (ADR-0006).

// A spinner for data still on its way.
function Pending() {
  return (
    <div data-state="loading" class="p-1">
      <Spinner />
    </div>
  );
}

// A check failed: the description, and a link to report the error.
function Fault(props: {
  base?: string;
  lang: string;
  description: JSX.Element;
  error: Error;
  check?: string;
}) {
  return (
    <div data-state="error">
      <p class="text-muted">{props.description}</p>
      <Issue
        base={props.base}
        lang={props.lang}
        error={props.error}
        check={props.check}
      />
    </div>
  );
}

// Nothing to show: muted text.
function Quiet(props: {
  state: ItemState["state"];
  class?: string;
  children: JSX.Element;
}) {
  return (
    <p
      data-state={props.state}
      class={["text-muted", props.class].filter(Boolean).join(" ")}
    >
      {props.children}
    </p>
  );
}

// One item's slot: the state it is in, from the checks that declare its key,
// and its children once one of them found data. The boundary catches what fails
// while drawing the children.
export function Slot(props: {
  base?: string;
  lang: string;
  description: JSX.Element;
  checks: CheckState[];
  children: JSX.Element;
}) {
  const view = () => item_state(props.checks);
  const state = () => view().state;
  const more = () => {
    const current = view();
    return current.state === "ready" && current.more;
  };
  // What arrives after a wait fades in where the spinner was. The spinner
  // leaves at once, so nothing moves while it is visible. What is there from
  // the start (no domain yet, a reload's kept data) shows without motion.
  // `waited` is a plain variable, read once as each branch is created: a CSS
  // animation runs when its element is inserted, so the class is enough.
  let waited = false;
  createComputed(() => {
    if (state() === "loading") waited = true;
  });
  const arriving = () => (waited ? "animate-fade-in" : "");
  return (
    <ErrorBoundary
      fallback={(error: Error) => (
        <Fault
          base={props.base}
          lang={props.lang}
          description={props.description}
          error={error}
        />
      )}
    >
      <Switch>
        <Match when={state() === "idle" || state() === "unavailable"}>
          <Quiet state={state()}>{props.description}</Quiet>
        </Match>
        <Match when={state() === "loading"}>
          <div class="flex items-center gap-0.5">
            <p class="text-muted">{props.description}</p>
            <Pending />
          </div>
        </Match>
        <Match when={state() === "empty"}>
          <Quiet state="empty" class={arriving()}>
            {i18n("No information available", props.lang)}
          </Quiet>
        </Match>
        {/* The section draws the failure's link over the rows it covers. */}
        <Match when={state() === "error"}>
          <Quiet state="error">{props.description}</Quiet>
        </Match>
        <Match when={state() === "ready"}>
          {/* A box of its own, so it fades as one. It takes the row's gap
              (`gap-[inherit]`), and a spinner for more data sits by the last
              value, where the next one will appear. */}
          <div
            data-state="ready"
            class={`flex min-w-0 items-end gap-[inherit] ${arriving()}`}
          >
            {props.children}
            <Show when={more()}>
              <Pending />
            </Show>
          </div>
        </Match>
      </Switch>
    </ErrorBoundary>
  );
}
