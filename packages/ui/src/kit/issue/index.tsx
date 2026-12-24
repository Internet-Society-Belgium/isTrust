import i18n from "@istrust/i18n";
import { JSX, Match, onMount, Show, Switch } from "solid-js";
import {
  IconArrowDown,
  IconExternalLink,
  IconGitHub,
  IconInfo,
  IconOctagonAlert,
} from "../icon";
import { issueBug, issueFeature, issueURL } from "./url";

// `check`, when given, names what failed in the bug report.
export function Issue(props: {
  base?: string;
  lang: string;
  error: Error;
  check?: string;
}) {
  onMount(() => {
    console.error(props.error);
  });

  return (
    <Switch>
      <Match when={props.error.name === "UserError"}>
        <div class="text-negative flex items-center gap-2">
          <IconOctagonAlert />
          <p>{props.error.message}</p>
        </div>
      </Match>
      <Match when={props.error.name === "FeatureRequireWebextensionError"}>
        <IssueGetLink href={`${props.base ?? ""}#_get`}>
          {i18n("Only available in the extension", props.lang)}
        </IssueGetLink>
      </Match>
      <Match when={props.error.name === "FeatureMissingError"}>
        <IssueLink
          href={issueURL("enhancement", issueFeature(props.error.message))}
          icon={<IconGitHub />}
        >
          {i18n("Feature not available", props.lang)}
        </IssueLink>
      </Match>
      <Match when={true}>
        <IssueLink
          href={issueURL("bug", issueBug(props.error.message, props.check))}
          icon={<IconGitHub />}
        >
          {i18n("Unexpected error", props.lang)}
        </IssueLink>
      </Match>
    </Switch>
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
export function IssueGetLink(props: { href: string; children: JSX.Element }) {
  return (
    <IssueLink
      href={props.href}
      icon={
        <Show when={props.href.startsWith("#")} fallback={<IconExternalLink />}>
          <IconArrowDown />
        </Show>
      }
    >
      {props.children}
    </IssueLink>
  );
}

// A pill. Its sizes, shadow and focus gap are in `em`, so it keeps its look
// when the user enlarges the text; the focus ring (`base` layer) sits outside
// it, clear of its shadow. Its icon, after the text, shows where it goes.
export function IssueLink(props: {
  href: string;
  icon: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <IssueOverlay>
      <a
        href={props.href}
        class="pointer-events-auto relative inline-flex min-h-6 max-w-full items-center gap-[0.4em] rounded-full bg-white py-[0.14em] pr-[0.65em] pl-[0.8em] text-left text-sm leading-[1.3] font-medium text-balance shadow-[0_0_0_0.06em_rgb(15_23_42/0.08),0_0.05em_0.14em_rgb(15_23_42/0.14)] transition-shadow hover:shadow-[0_0_0_0.06em_rgb(15_23_42/0.12),0_0.08em_0.24em_rgb(15_23_42/0.18)] focus-visible:outline-offset-[max(2px,0.12em)] pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-2.5"
        target={!props.href.startsWith("#") ? "_blank" : undefined}
      >
        {props.children}
        {/* Decorative: the text says what the link does. */}
        <span aria-hidden="true" class="shrink-0">
          {props.icon}
        </span>
      </a>
    </IssueOverlay>
  );
}

// Over the rows a link stands for: they fade behind an 80% mask, and the link
// sits in the middle.
function IssueOverlay(props: { children: JSX.Element }) {
  return (
    <div class="bg-container/80 absolute inset-0 z-1 flex items-center justify-center py-0.5">
      {props.children}
    </div>
  );
}
