import type { BriefEnv } from "@/brief/env";
import { IconOctagonAlert } from "@/kit/icon";
import { after_mount } from "@/kit/motion";
import { Spinner } from "@/kit/spinner";
import { Issue, issue_view, type Where } from "@/shell/issue";
import i18n from "@istrust/i18n";
import { ErrorBoundary, JSX, Match, Show, Switch } from "solid-js";
import { ItemState } from "./state";

export { item_state, type CheckState, type ItemState } from "./state";

type SlotEnv = Pick<BriefEnv, "lang" | "app">;

// The E2E tests' `data-state` markers are set only here (ADR-0007).

function Pending() {
  return (
    <div data-state="loading" class="p-1">
      <Spinner />
    </div>
  );
}

function Loading(props: { children: JSX.Element }) {
  return (
    <div class="flex items-center gap-0.5">
      <p class="text-muted">{props.children}</p>
      <Pending />
    </div>
  );
}

// One box, so it fades as one; more data's spinner sits where it will show.
function Ready(props: {
  state: ItemState;
  class: string;
  fade?: boolean;
  children: JSX.Element;
}) {
  return (
    <div
      data-state="ready"
      class={props.class}
      classList={{ "animate-fade-in": props.fade }}
    >
      {props.children}
      <Show when={props.state.state === "ready" && props.state.more}>
        <Pending />
      </Show>
    </div>
  );
}

function Fault(props: Where & { description: JSX.Element; error: Error }) {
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

export function Slot(
  props: SlotEnv & {
    description: JSX.Element;
    state: ItemState;
    children: JSX.Element;
  },
) {
  const state = () => props.state.state;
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
          <Loading>{props.description}</Loading>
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
          <Ready
            state={props.state}
            class="flex min-w-0 items-end gap-[inherit]"
            fade={arrived()}
          >
            {props.children}
          </Ready>
        </Match>
      </Switch>
    </ErrorBoundary>
  );
}

export function DomainSlot(
  props: SlotEnv & { state: ItemState; children: JSX.Element },
) {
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

  return (
    <Switch>
      <Match when={state() === "idle"}>
        <Quiet state="idle">{i18n("Domain name", props.lang)}</Quiet>
      </Match>
      <Match when={state() === "loading"}>
        <Loading>{i18n("Configuring", props.lang)}</Loading>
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
                class="flex items-center gap-2 text-negative"
              >
                <IconOctagonAlert />
                <p>{view().text}</p>
              </div>
            )}
          </Show>
        )}
      </Match>
      <Match when={state() === "ready"}>
        <Ready state={props.state} class="flex min-w-0 items-center gap-0.5">
          {props.children}
        </Ready>
      </Match>
    </Switch>
  );
}
