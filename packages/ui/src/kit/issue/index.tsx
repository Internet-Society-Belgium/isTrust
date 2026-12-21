import i18n from "@istrust/i18n";
import { JSX, Match, onMount, Show, Switch } from "solid-js";
import {
  IconArrowDown,
  IconExternalLink,
  IconGitHub,
  IconInfo,
  IconKey,
  IconOctagonAlert,
} from "../icon";
import { issueBug, issueFeature, issueURL } from "./url";

// `check`, when given, names what failed in the bug report. `describedby`,
// when given, names the rows the link covers, for screen readers.
export function Issue(props: {
  base?: string;
  lang: string;
  error: Error;
  check?: string;
  describedby?: string;
}) {
  onMount(() => {
    console.error(props.error);
  });

  return (
    <Switch>
      <Match when={props.error.name === "UserError"}>
        <div class="text-bad flex items-center gap-2">
          <IconOctagonAlert />
          <p>{props.error.message}</p>
        </div>
      </Match>
      <Match when={props.error.name === "FeatureRequireWebextensionError"}>
        <IssueGetLink
          href={`${props.base ?? ""}#_get`}
          describedby={props.describedby}
        >
          {i18n("Only available in the extension", props.lang)}
        </IssueGetLink>
      </Match>
      <Match when={props.error.name === "FeatureMissingError"}>
        <IssueLink
          href={issueURL("enhancement", issueFeature(props.error.message))}
          icon={<IconGitHub />}
          describedby={props.describedby}
        >
          {i18n("Feature not available", props.lang)}
        </IssueLink>
      </Match>
      <Match when={true}>
        <IssueLink
          href={issueURL("bug", issueBug(props.error.message, props.check))}
          icon={
            <span class="text-bad">
              <IconOctagonAlert />
            </span>
          }
          describedby={props.describedby}
        >
          {i18n("Unexpected error", props.lang)}
        </IssueLink>
      </Match>
    </Switch>
  );
}

// The pills share their shape. Their sizes, shadow and focus gap are in `em`,
// so they keep their look when the user enlarges the text. The browser's focus
// ring (`base` layer) sits outside the pill, so it shows on the dark one too.
const pill =
  "pointer-events-auto inline-flex min-h-6 max-w-full items-center gap-[0.4em] rounded-full border-0 py-[0.14em] pr-[0.8em] pl-[0.65em] text-left text-sm leading-[1.3] font-semibold text-balance focus-visible:outline-offset-[max(2px,0.12em)]";

// A link's or a button's icon: decorative, its text says what it does.
function PillIcon(props: { children: JSX.Element }) {
  return (
    <span aria-hidden="true" class="shrink-0">
      {props.children}
    </span>
  );
}

// Where there is nowhere useful to go: a flat label, not a pill, so it
// doesn't look like a button.
export function IssueNote(props: { children: JSX.Element }) {
  return (
    <IssueOverlay>
      <p
        role="note"
        class="ring-accented inline-flex max-w-full items-center gap-[0.4em] rounded-[0.45em] bg-white py-[0.14em] pr-[0.8em] pl-[0.65em] text-left text-sm leading-[1.3] font-medium text-balance ring-1 ring-inset"
      >
        <span aria-hidden="true" class="text-muted shrink-0">
          <IconInfo />
        </span>
        {props.children}
      </p>
    </IssueOverlay>
  );
}

// Where to get what is missing: down the same page, or out to another site.
export function IssueGetLink(props: {
  href: string;
  describedby?: string;
  children: JSX.Element;
}) {
  return (
    <IssueLink
      href={props.href}
      icon={
        <Show when={props.href.startsWith("#")} fallback={<IconExternalLink />}>
          <IconArrowDown />
        </Show>
      }
      describedby={props.describedby}
    >
      {props.children}
    </IssueLink>
  );
}

// What the app can get on a click, such as a permission the browser asks the
// user for: the one pill in the primary colour, as it is the one to act on.
export function IssueGetButton(props: {
  onClick: () => void;
  describedby?: string;
  children: JSX.Element;
}) {
  return (
    <IssueOverlay>
      <button
        type="button"
        aria-describedby={props.describedby}
        // Read at the click, not when bound: Solid binds handlers once.
        onClick={() => {
          props.onClick();
        }}
        class={`${pill} bg-primary-dark hover:bg-primary-darker cursor-pointer text-white shadow-[0_0.05em_0.14em_rgb(15_23_42/0.22)] transition-[background-color,box-shadow] hover:shadow-[0_0.08em_0.24em_rgb(15_23_42/0.26)]`}
      >
        <PillIcon>
          <IconKey />
        </PillIcon>
        {props.children}
      </button>
    </IssueOverlay>
  );
}

export function IssueLink(props: {
  href: string;
  icon: JSX.Element;
  describedby?: string;
  children: JSX.Element;
}) {
  return (
    <IssueOverlay>
      <a
        href={props.href}
        aria-describedby={props.describedby}
        class={`${pill} bg-white shadow-[0_0_0_0.06em_rgb(15_23_42/0.08),0_0.05em_0.14em_rgb(15_23_42/0.14)] transition-shadow hover:shadow-[0_0_0_0.06em_rgb(15_23_42/0.12),0_0.08em_0.24em_rgb(15_23_42/0.18)]`}
        target={!props.href.startsWith("#") ? "_blank" : undefined}
      >
        <PillIcon>{props.icon}</PillIcon>
        {props.children}
      </a>
    </IssueOverlay>
  );
}

// Over the rows a link stands for: their titles fade behind an 80% mask, and
// the link sits in the middle. The mask starts at `--issue-inset`, which a
// brief's rows set to their icon's width, so the icons stay clear and show
// what is behind. Clicks pass through to the icons' titles.
function IssueOverlay(props: { children: JSX.Element }) {
  return (
    <div class="pointer-events-none absolute inset-0 z-1 flex items-center justify-center py-0.5 pl-[var(--issue-inset,0px)]">
      <div class="bg-container/80 absolute inset-y-0 right-0 left-[var(--issue-inset,0px)]" />
      <div class="relative flex max-w-full justify-center">
        {props.children}
      </div>
    </div>
  );
}
