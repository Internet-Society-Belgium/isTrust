import i18n from "@istrust/i18n";
import { ErrorBoundary, JSX, Match, Show, Switch } from "solid-js";
import { IconBadgeCheck, IconInfo, IconInfoNotice } from "../kit/icon";
import { Issue } from "../kit/issue";
import { after_mount } from "../kit/motion";
import { Spinner } from "../kit/spinner";
import { ItemState, VerificationState } from "./state";

export {
  item_state,
  verification_state,
  type CheckState,
  type ItemState,
  type VerificationState,
} from "./state";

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
  base?: string;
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

// What a value's verification state says, in the user's language.
function verification_title(state: VerificationState, lang: string) {
  switch (state.status) {
    case "checking":
      return i18n("Checking verification", lang);
    case "verified":
      return i18n("Verified", lang);
    case "outdated":
      return i18n("Verified before the current registration", lang);
    case "declared":
      return i18n("Declared, not verified", lang);
    case "failed":
      return i18n("Verification could not be checked", lang);
  }
}

// The icon at the end of a value about the owner, which opens its sources: a
// spinner while it is being checked, a filled badge once verified, the info
// icon when only declared or verified for a previous owner, and the info
// icon with a dot when it could not be checked (a notice waits inside). Grey:
// colour is kept for indicators. All the same size, so the row doesn't move
// when one replaces another.
export function VerificationMark(props: {
  state: VerificationState;
  lang: string;
}) {
  const status = () => props.state.status;
  return (
    <span
      class="inline-flex size-4 items-center justify-center"
      title={verification_title(props.state, props.lang)}
      data-state={
        status() === "checking"
          ? "loading"
          : status() === "failed"
            ? "error"
            : undefined
      }
    >
      <Switch>
        <Match when={status() === "checking"}>
          <Spinner />
        </Match>
        <Match when={status() === "verified"}>
          <IconBadgeCheck />
        </Match>
        <Match when={status() === "failed"}>
          <IconInfoNotice />
        </Match>
        <Match when={status() === "declared" || status() === "outdated"}>
          <IconInfo />
        </Match>
      </Switch>
    </span>
  );
}

// The heading of a value's sources: how far it is verified, and when the check
// failed, the link to report it. `undated`: a CA verified it, but with no
// registration date, the certificate's date was not compared.
export function VerificationNotice(props: {
  state: VerificationState;
  lang: string;
  base?: string;
  undated?: boolean;
}) {
  const failure = () =>
    props.state.status === "failed" ? props.state : undefined;
  return (
    <div class="mb-1">
      <p class="font-medium">{verification_title(props.state, props.lang)}</p>
      <Show when={props.undated === true}>
        <p class="text-muted">
          {i18n(
            "Registration date unknown: certificate not compared",
            props.lang,
          )}
        </p>
      </Show>
      <Show when={failure()}>
        {(failure) => (
          <Issue
            base={props.base}
            lang={props.lang}
            error={failure().error}
            check={failure().check}
          />
        )}
      </Show>
    </div>
  );
}
