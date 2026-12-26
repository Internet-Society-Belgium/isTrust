import { JSX, Match, Show, Switch } from "solid-js";
import {
  IconArrowDown,
  IconExternalLink,
  IconGitHub,
  IconInfo,
  IconOctagonAlert,
} from "../../kit/icon";
import type { App } from "./url";
import { issue_view, type IssueView } from "./view";

export { issue_view, type IssueView } from "./view";
export type { App } from "./url";

// An error, over what it keeps from its data: it covers its nearest positioned
// box (an item's row, a section's cover, the header) behind an 80% mask, and
// says what went wrong in the middle. `check`, when given, names what failed
// in the bug report.
export function Issue(props: {
  error: Error;
  lang: string;
  app: App;
  check?: string;
}) {
  const view = () =>
    issue_view(props.error, {
      lang: props.lang,
      app: props.app,
      check: props.check,
    });

  return (
    <div class="bg-container/80 absolute inset-0 z-1 flex items-center justify-center py-0.5">
      <IssueBody view={view()} />
    </div>
  );
}

function IssueBody(props: { view: IssueView }) {
  return (
    <Switch>
      <Match when={props.view.kind === "message" || props.view.kind === "note"}>
        <IssueNote negative={props.view.kind === "message"}>
          {props.view.text}
        </IssueNote>
      </Match>
      <Match
        when={
          (props.view.kind === "get" || props.view.kind === "report") &&
          props.view
        }
      >
        {(link) => (
          <IssueLink
            href={link().href}
            icon={
              <Show when={link().kind === "get"} fallback={<IconGitHub />}>
                <Show
                  when={link().href.startsWith("#")}
                  fallback={<IconExternalLink />}
                >
                  <IconArrowDown />
                </Show>
              </Show>
            }
          >
            {link().text}
          </IssueLink>
        )}
      </Match>
    </Switch>
  );
}

// Where there is nowhere useful to go: a flat label, not a pill, so it
// doesn't look like a button. Red when it is the user's own mistake.
function IssueNote(props: { negative: boolean; children: JSX.Element }) {
  return (
    <p
      role="note"
      class="ring-accented inline-flex max-w-full items-center gap-[0.4em] rounded-[0.45em] bg-white py-[0.14em] pr-[0.8em] pl-[0.65em] text-left text-sm leading-[1.3] font-medium text-balance ring-1 ring-inset"
      classList={{ "text-negative": props.negative }}
    >
      <span
        aria-hidden="true"
        class="shrink-0"
        classList={{ "text-muted": !props.negative }}
      >
        <Show when={props.negative} fallback={<IconInfo />}>
          <IconOctagonAlert />
        </Show>
      </span>
      {props.children}
    </p>
  );
}

// A pill. Its sizes, shadow and focus gap are in `em`, so it keeps its look
// when the user enlarges the text; the focus ring (`base` layer) sits outside
// it, clear of its shadow. Its icon, after the text, shows where it goes.
function IssueLink(props: {
  href: string;
  icon: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <a
      href={props.href}
      class="pointer-events-auto relative inline-flex min-h-6 max-w-full items-center gap-[0.4em] rounded-full bg-white py-[0.14em] pr-[0.65em] pl-[0.8em] text-left text-sm leading-[1.3] font-medium text-balance shadow-sm ring-1 ring-slate-900/8 transition-shadow hover:shadow-md focus-visible:outline-offset-[max(2px,0.12em)] pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-2.5"
      target={!props.href.startsWith("#") ? "_blank" : undefined}
    >
      {props.children}
      {/* Decorative: the text says what the link does. */}
      <span aria-hidden="true" class="shrink-0">
        {props.icon}
      </span>
    </a>
  );
}
