import i18n from "@istrust/i18n";
import { ErrorBoundary, JSX, Match, Show, Switch } from "solid-js";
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
function Quiet(props: { state: ItemState["state"]; children: JSX.Element }) {
  return (
    <p data-state={props.state} class="text-muted">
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
  // A failure the section already explains over its rows: no link per row.
  covered?: boolean;
  children: JSX.Element;
}) {
  const view = () => item_state(props.checks);
  const state = () => view().state;
  const failure = () => {
    const current = view();
    return current.state === "error" ? current : undefined;
  };
  const more = () => {
    const current = view();
    return current.state === "ready" && current.more;
  };
  const fault = (error: Error, check?: string) => (
    <Fault
      base={props.base}
      lang={props.lang}
      description={props.description}
      error={error}
      check={check}
    />
  );

  return (
    <ErrorBoundary fallback={(error: Error) => fault(error)}>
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
          <Quiet state="empty">
            {i18n("No information available", props.lang)}
          </Quiet>
        </Match>
        <Match when={failure() && props.covered}>
          <Quiet state="error">{props.description}</Quiet>
        </Match>
        <Match when={failure()}>
          {(failure) => fault(failure().error, failure().check)}
        </Match>
        <Match when={state() === "ready"}>
          <div data-state="ready" class="contents">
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
