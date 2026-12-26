import i18n from "@istrust/i18n";
import { ErrorBoundary, JSX, Match, Show, Switch } from "solid-js";
import { Issue, issue_view, type App } from "../components/issue";
import { IconOctagonAlert } from "../kit/icon";
import { after_mount } from "../kit/motion";
import { Spinner } from "../kit/spinner";
import { ItemState } from "./state";

export { item_state, type CheckState, type ItemState } from "./state";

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
  app: App;
  lang: string;
  description: JSX.Element;
  error: Error;
  check?: string;
}) {
  return (
    <div data-state="error">
      <p class="text-muted">{props.description}</p>
      <Issue
        app={props.app}
        lang={props.lang}
        error={props.error}
        check={props.check}
      />
    </div>
  );
}

// Nothing to show: muted text. It fades in when it arrives after a wait.
function Quiet(props: {
  state: ItemState["state"];
  fade?: boolean;
  children: JSX.Element;
}) {
  return (
    <p
      data-state={props.state}
      class="text-muted"
      classList={{ "animate-fade-in": props.fade }}
    >
      {props.children}
    </p>
  );
}

// One item's slot: the state it is in (`item_state` of the checks that
// declare its key), and its children once one of them found data. The
// boundary catches what fails while drawing the children.
export function Slot(props: {
  app: App;
  lang: string;
  description: JSX.Element;
  state: ItemState;
  children: JSX.Element;
}) {
  const state = () => props.state.state;
  const more = () => {
    const current = props.state;
    return current.state === "ready" && current.more;
  };
  // What arrives after the slot is on screen fades in where the spinner was.
  // The spinner leaves at once, so nothing moves while it is visible. What is
  // there from the start shows without motion, and a reload keeps the ready
  // box, so its kept data doesn't move either.
  const arrived = after_mount();
  return (
    <ErrorBoundary
      fallback={(error: Error) => {
        console.error(error);
        return (
          <Fault
            app={props.app}
            lang={props.lang}
            description={props.description}
            error={error}
          />
        );
      }}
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
          <Quiet state="empty" fade={arrived()}>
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
            class="flex min-w-0 items-end gap-[inherit]"
            classList={{ "animate-fade-in": arrived() }}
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

// The domain the brief is about, in the header: what to type while there is
// none, "Configuring" while it resolves, the user's mistake in red, any other
// failure over the header, and the names once found (kept, with a spinner,
// while a reload resolves them again).
export function DomainSlot(props: {
  app: App;
  lang: string;
  state: ItemState;
  children: JSX.Element;
}) {
  const state = () => props.state.state;
  const failure = () => {
    const current = props.state;
    if (current.state !== "error") return undefined;
    const view = issue_view(current.error, {
      lang: props.lang,
      app: props.app,
      check: current.check,
    });
    return { ...current, view };
  };
  const more = () => {
    const current = props.state;
    return current.state === "ready" && current.more;
  };

  return (
    <Switch>
      <Match when={state() === "idle"}>
        <Quiet state="idle">{i18n("Domain name", props.lang)}</Quiet>
      </Match>
      <Match when={state() === "loading"}>
        <div class="flex items-center gap-0.5">
          <p class="text-muted">{i18n("Configuring", props.lang)}</p>
          <Pending />
        </div>
      </Match>
      <Match when={failure()}>
        {(failed) => (
          <Show
            when={failed().view.kind === "message" && failed().view}
            fallback={
              <Fault
                app={props.app}
                lang={props.lang}
                description={i18n("Domain name", props.lang)}
                error={failed().error}
                check={failed().check}
              />
            }
          >
            {(view) => (
              <div
                data-state="error"
                class="text-negative flex items-center gap-2"
              >
                <IconOctagonAlert />
                <p>{view().text}</p>
              </div>
            )}
          </Show>
        )}
      </Match>
      <Match when={state() === "ready"}>
        <div data-state="ready" class="flex min-w-0 items-center gap-0.5">
          {props.children}
          <Show when={more()}>
            <Pending />
          </Show>
        </div>
      </Match>
    </Switch>
  );
}
