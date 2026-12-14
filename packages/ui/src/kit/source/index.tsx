import i18n from "@istrust/i18n";
import { For, Show } from "solid-js";
import { Country } from "../country";
import { IconExternalLink, IconInfo } from "../icon";
import { List } from "../list";
import { Popover } from "../popover";

// Where a finding comes from, and how far that source verified it.
export interface SourceItem {
  organization: string;
  country?: string;
  links: string[];
  verification?: "identity" | "legitimacy";
  verifier?: "ca" | "registry";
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
}) {
  return (
    <Show when={props.sources.length > 0}>
      <Popover
        trigger={<IconInfo />}
        triggerClass={
          props.type === "good"
            ? "hover:bg-good/10"
            : props.type === "warning"
              ? "hover:bg-warning/10"
              : props.type === "bad"
                ? "hover:bg-bad/10"
                : "hover:bg-container-darker"
        }
      >
        <span>{i18n("Information provided", props.lang)}</span>
        <div class="flex items-center gap-1">
          <span>{i18n("by", props.lang)}</span>
          <Sources
            lang={props.lang}
            sources={props.sources}
            owner={props.owner}
          />
        </div>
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

  return (
    <List each={props.sources}>
      {(source) => (
        <div class="flex items-center gap-1">
          <Show when={source.organization}>
            {(organization) => <>{organization()}</>}
          </Show>
          <Show when={source.country}>
            {(country) => (
              <Country lang={props.lang} type="icon" value={country()} />
            )}
          </Show>
          <Show when={source.links}>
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
            <span class="text-muted">({verification(source)})</span>
          </Show>
        </div>
      )}
    </List>
  );
}
