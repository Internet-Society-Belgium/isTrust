import i18n from "@istrust/i18n";
import { ErrorBoundary, JSX, Match, Show, Switch } from "solid-js";
import { IconOctagonAlert } from "../../kit/icon";
import { after_mount } from "../../kit/motion";
import { Spinner } from "../../kit/spinner";
import type { App } from "../../shell/app";
import { Issue, issue_view } from "../../shell/issue";
import { ItemState } from "./state";

export { item_state, type CheckState, type ItemState } from "./state";

// The `data-state` markers are hooks for the E2E tests, set only here
// (ADR-0006).

function Pending() {
  return (
    <div data-state="loading" class="p-1">
      <Spinner />
    </div>
  );
}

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
  // The spinner leaves at once: nothing moves while it is visible.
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
