import i18n from "@istrust/i18n";
import { ErrorBoundary, JSX, Match, Show, Suspense, Switch } from "solid-js";
import { Issue } from "../kit/issue";
import { CheckState, item_state, partly_pending } from "./state";

// The `data-state` markers (loading, error, unavailable, empty, ready) are
// hooks for the E2E tests in tests/e2e-chrome: they don't depend on the
// language, unlike the text. They are set in this folder only (ADR-0006).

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
  state: "unavailable" | "empty";
  children: JSX.Element;
}) {
  return (
    <p data-state={props.state} class="text-muted">
      {props.children}
    </p>
  );
}

// One item's slot: waits for its value, and shows the state it is in.
// `value` is undefined when its check could not run.
export function Slot<T>(props: {
  base?: string;
  lang: string;
  description: JSX.Element;
  value?: T[];
  // eslint-disable-next-line no-unused-vars
  children: (items: T[]) => JSX.Element;
}) {
  const checks = (): CheckState[] =>
    props.value === undefined
      ? [{ status: "unavailable", has: false }]
      : [{ status: "done", has: props.value.length > 0 }];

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
      <Suspense
        fallback={
          <div class="flex items-center gap-0.5">
            <p class="text-muted">{props.description}</p>
            <Pending />
          </div>
        }
      >
        <Switch>
          <Match when={item_state(checks()) === "unavailable"}>
            <Quiet state="unavailable">{props.description}</Quiet>
          </Match>
          <Match when={item_state(checks()) === "empty"}>
            <Quiet state="empty">
              {i18n("No information available", props.lang)}
            </Quiet>
          </Match>
          <Match when={item_state(checks()) === "ready" && props.value}>
            {(value) => (
              <div data-state="ready" class="contents">
                {props.children(value())}
                <Show when={partly_pending(checks())}>
                  <Pending />
                </Show>
              </div>
            )}
          </Match>
        </Switch>
      </Suspense>
    </ErrorBoundary>
  );
}
