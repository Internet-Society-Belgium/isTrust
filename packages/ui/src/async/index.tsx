import i18n from "@istrust/i18n";
import { ErrorBoundary, JSX, Match, Show, Switch } from "solid-js";
import { Issue } from "../kit/issue";
import { CheckState, item_state, partly_pending } from "./state";

// The `data-state` markers (loading, error, unavailable, empty, ready,
// not-available) are hooks for the E2E tests in tests/e2e-chrome: they don't
// depend on the language, unlike the text. They are set in this folder only
// (ADR-0006).

// A spinner for data still on its way.
export function Pending() {
  return (
    <div data-state="loading" class="p-1">
      <div class="border-muted/75 size-4 animate-spin rounded-full border-2 border-t-transparent" />
    </div>
  );
}

// A check failed: the description, and a link to report the error.
export function Fault(props: {
  base?: string;
  lang: string;
  description: JSX.Element;
  error: Error;
}) {
  return (
    <div data-state="error">
      <p class="text-muted">{props.description}</p>
      <Issue base={props.base} lang={props.lang} error={props.error} />
    </div>
  );
}

// Nothing to show: muted text.
export function Quiet(props: {
  state: "not-available" | "unavailable" | "empty";
  children: JSX.Element;
}) {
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
  children: JSX.Element;
}) {
  const state = () => item_state(props.checks);
  const fault = (error: Error) => (
    <Fault
      base={props.base}
      lang={props.lang}
      description={props.description}
      error={error}
    />
  );

  return (
    <ErrorBoundary fallback={fault}>
      <Switch>
        <Match when={state() === "not-available"}>
          <Quiet state="not-available">{props.description}</Quiet>
        </Match>
        <Match when={state() === "unavailable"}>
          <Quiet state="unavailable">{props.description}</Quiet>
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
        <Match
          when={
            state() === "error" &&
            props.checks.find((check) => check.error !== undefined)?.error
          }
        >
          {(error) => fault(error())}
        </Match>
        <Match when={state() === "ready"}>
          <div data-state="ready" class="contents">
            {props.children}
            <Show when={partly_pending(props.checks)}>
              <Pending />
            </Show>
          </div>
        </Match>
      </Switch>
    </ErrorBoundary>
  );
}
