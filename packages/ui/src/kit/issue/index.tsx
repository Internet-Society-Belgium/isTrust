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
        <div class="text-bad flex items-center gap-2">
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
        <IssueFeatureMissing lang={props.lang} message={props.error.message} />
      </Match>
      <Match when={true}>
        <IssueUnexpectedError
          lang={props.lang}
          message={props.error.message}
          check={props.check}
        />
      </Match>
    </Switch>
  );
}

function IssueFeatureMissing(props: { lang: string; message: string }) {
  return (
    <IssueLink href={issueURL("enhancement", issueFeature(props.message))}>
      {i18n("Feature not available", props.lang)}
      <IconGitHub />
    </IssueLink>
  );
}

function IssueUnexpectedError(props: {
  lang: string;
  message: string;
  check?: string;
}) {
  return (
    <IssueLink href={issueURL("bug", issueBug(props.message, props.check))}>
      {i18n("Unexpected error", props.lang)}
      <IconGitHub />
    </IssueLink>
  );
}

// Where there is nowhere useful to go: plain text, so it doesn't look like a
// button. It wraps, so a long translation stays inside the frame.
export function IssueNote(props: { children: JSX.Element }) {
  return (
    <div class="bg-container/90 absolute inset-0 top-0 z-1">
      <div class="flex h-full items-center justify-center px-2">
        <p class="text-muted flex items-center gap-1.5 text-center text-sm font-medium text-balance">
          <span class="shrink-0">
            <IconInfo />
          </span>
          {props.children}
        </p>
      </div>
    </div>
  );
}

// Where to get what is missing: down the same page, or out to another site.
export function IssueGetLink(props: { href: string; children: JSX.Element }) {
  return (
    <IssueLink href={props.href}>
      {props.children}
      <Show when={props.href.startsWith("#")} fallback={<IconExternalLink />}>
        <IconArrowDown />
      </Show>
    </IssueLink>
  );
}

// What the app can get on a click, such as a permission the browser asks the
// user for: shaped like the links, with the primary colour in its text.
export function IssueGetButton(props: {
  onClick: () => void;
  children: JSX.Element;
}) {
  return (
    <IssueOverlay>
      <button
        type="button"
        // Read at the click, not when bound: Solid binds handlers once.
        onClick={() => {
          props.onClick();
        }}
        class="bg-container text-primary ring-primary/25 hover:bg-primary/10 pointer-events-auto flex cursor-pointer items-center gap-1 rounded-md border-0 px-1.5 py-0.5 text-sm font-medium text-nowrap shadow ring transition-colors ring-inset"
      >
        {props.children}
      </button>
    </IssueOverlay>
  );
}

export function IssueLink(props: { href: string; children: JSX.Element }) {
  return (
    <IssueOverlay>
      <a
        href={props.href}
        class="ring-border bg-container hover:bg-container-darker pointer-events-auto flex items-center gap-1 rounded-md border-0 px-1.5 py-0.5 text-sm font-medium text-nowrap shadow ring transition-colors ring-inset"
        target={!props.href.startsWith("#") ? "_blank" : undefined}
      >
        {props.children}
      </a>
    </IssueOverlay>
  );
}

// Dims the rows under it and centres what the user can click.
function IssueOverlay(props: { children: JSX.Element }) {
  return (
    <div class="bg-container/75 absolute inset-0 top-0 z-1">
      <div class="flex h-full items-center justify-center">
        {props.children}
      </div>
    </div>
  );
}
