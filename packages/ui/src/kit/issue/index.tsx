import i18n from "@istrust/i18n";
import { JSX, Match, onMount, Switch } from "solid-js";
import { IconGitHub, IconInfo } from "../icon";
import { issueBug, issueFeature, issueURL } from "./url";

export function Issue(props: { base?: string; lang: string; error: Error }) {
  onMount(() => {
    console.error(props.error);
  });

  return (
    <Switch>
      <Match when={props.error.name === "UserError"}>
        <div class="text-bad flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            class=""
            data-copyright="Icon from Lucide by Lucide Contributors - https://github.com/lucide-icons/lucide/blob/main/LICENSE"
          >
            <path
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 16h.01M12 8v4m3.312-10a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z"
            />
          </svg>
          <p>{props.error.message}</p>
        </div>
      </Match>
      <Match when={props.error.name === "FeatureRequireWebextensionError"}>
        <IssueLink href={`${props.base !== undefined ? props.base : ""}#_get`}>
          {i18n("Only available in the extension", props.lang)}
        </IssueLink>
      </Match>
      <Match when={props.error.name === "FeatureMissingError"}>
        <IssueFeatureMissing lang={props.lang} message={props.error.message} />
      </Match>
      <Match when={true}>
        <IssueUnexpectedError lang={props.lang} message={props.error.message} />
      </Match>
    </Switch>
  );
}

export function IssueFeatureMissing(props: { lang: string; message: string }) {
  return (
    <IssueLink href={issueURL("enhancement", issueFeature(props.message))}>
      {i18n("Feature not available", props.lang)}
      <IconGitHub />
    </IssueLink>
  );
}

export function IssueUnexpectedError(props: { lang: string; message: string }) {
  return (
    <IssueLink href={issueURL("bug", issueBug(props.message))}>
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

export function IssueLink(props: { href: string; children: JSX.Element }) {
  return (
    <div class="bg-container/75 absolute inset-0 top-0 z-1">
      <div class="flex h-full items-center justify-center">
        <a
          href={props.href}
          class="ring-border bg-container hover:bg-container-darker pointer-events-auto flex items-center gap-1 rounded-md border-0 px-1.5 py-0.5 text-sm font-medium text-nowrap shadow ring transition-colors ring-inset"
          target={!props.href.startsWith("#") ? "_blank" : undefined}
        >
          {props.children}
        </a>
      </div>
    </div>
  );
}

export function IssueButton(props: {
  children: JSX.Element;
  onClick: () => void;
}) {
  return (
    <div class="bg-container/75 absolute inset-0 top-0 z-1">
      <div class="flex h-full items-center justify-center">
        <button
          class="ring-border bg-container hover:bg-container-darker pointer-events-auto flex items-center gap-1 rounded-md border-0 px-1.5 py-0.5 text-sm font-medium text-nowrap shadow ring transition-colors ring-inset"
          onClick={() => {
            props.onClick();
          }}
        >
          {props.children}
        </button>
      </div>
    </div>
  );
}
