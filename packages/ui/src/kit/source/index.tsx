import i18n from "@istrust/i18n";
import { For, JSX, Show } from "solid-js";
import { Country } from "../country";
import { IconExternalLink, IconInfo } from "../icon";
import { List } from "../list";
import { Popover } from "../popover";

// The trigger's hover colour: the colour of the rule it belongs to, if any.
// Written out in full, so Tailwind finds the classes.
const HOVER = {
  good: "hover:bg-good/10",
  warning: "hover:bg-warning/10",
  bad: "hover:bg-bad/10",
};

// Where a finding comes from, and how far that source verified it.
export interface SourceItem {
  organization: string;
  country?: string;
  links: string[];
  verification?: "identity" | "legitimacy";
  verifier?: "ca" | "registry";
  // When the verification was given, as an ISO date.
  issued?: string;
}

// A classification a source gave the finding, already named.
export interface LabelItem {
  name: string;
  source: SourceItem;
}

export function Source(props: {
  sources: SourceItem[];
  labels?: LabelItem[];
  lang: string;
  // A claim about the owner: says, for each source, how far it verified it.
  owner?: boolean;
  type?: "good" | "warning" | "bad";
  // What opens the sources, in place of the info icon, and what heads them.
  trigger?: JSX.Element;
  heading?: JSX.Element;
}) {
  return (
    <Show when={props.sources.length > 0 || props.trigger !== undefined}>
      <Popover
        trigger={props.trigger ?? <IconInfo />}
        triggerClass={
          props.type === undefined
            ? "hover:bg-container-darker"
            : HOVER[props.type]
        }
      >
        {props.heading}
        <Show when={props.sources.length > 0}>
          <span>{i18n("Information provided", props.lang)}</span>
          <div class="flex items-center gap-1">
            <span>{i18n("by", props.lang)}</span>
            <Sources
              lang={props.lang}
              sources={props.sources}
              owner={props.owner}
            />
          </div>
        </Show>
        <For each={props.labels}>
          {(label) => (
            <div class="flex items-center gap-1">
              <span>{label.name}</span>
              <span>{i18n("by", props.lang)}</span>
              <Sources lang={props.lang} sources={[label.source]} />
            </div>
          )}
        </For>
      </Popover>
    </Show>
  );
}

function Sources(props: {
  sources: SourceItem[];
  lang: string;
  owner?: boolean;
}) {
  const verification = (source: SourceItem) => {
    switch (source.verification) {
      case "legitimacy":
        return i18n("legitimacy verified", props.lang);
      case "identity":
        return i18n("identity verified", props.lang);
      case undefined:
        return i18n("declared", props.lang);
    }
  };

  // When a CA verified it, as in "1 Feb 2026": the date the rules compare with
  // the registration.
  const date = (issued: string) =>
    new Date(issued).toLocaleDateString(props.lang, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <List each={props.sources}>
      {(source) => (
        <div class="flex items-center gap-1">
          <Show when={source().organization}>
            {(organization) => <>{organization()}</>}
          </Show>
          <Show when={source().country}>
            {(country) => (
              <Country lang={props.lang} type="icon" value={country()} />
            )}
          </Show>
          <Show when={source().links}>
            {(links) => (
              <For each={links()}>
                {(link) => (
                  <a href={link} target="_blank">
                    <IconExternalLink />
                  </a>
                )}
              </For>
            )}
          </Show>
          <Show when={props.owner === true}>
            <span class="text-muted">
              ({verification(source())}
              <Show when={source().issued}>
                {(issued) => (
                  <>
                    , {i18n("issued", props.lang)} {date(issued())}
                  </>
                )}
              </Show>
              )
            </span>
          </Show>
        </div>
      )}
    </List>
  );
}
