import i18n from "@istrust/i18n";
import { For, Match, Show, Switch } from "solid-js";
import { Country } from "../country";
import {
  IconAlert,
  IconBadgeCheck,
  IconBadgeQuestion,
  IconExternalLink,
  IconInfo,
} from "../icon";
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

export function Source(props: {
  sources: SourceItem[];
  lang: string;
  // A claim about the owner: shows whether any source verified it.
  owner?: boolean;
  type?: "good" | "warning" | "bad";
}) {
  const verified = () =>
    props.sources.some((source) => source.verification !== undefined);

  return (
    <Switch>
      <Match when={props.owner === true || verified()}>
        <Popover
          trigger={
            <Switch>
              <Match when={verified()}>
                <IconBadgeCheck />
              </Match>
              <Match when={true}>
                <IconBadgeQuestion />
              </Match>
            </Switch>
          }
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
          <Switch>
            <Match when={!verified()}>
              <div class="flex items-center gap-1">
                <IconAlert />{" "}
                {i18n("Information without verification", props.lang)}
              </div>
              <Show when={props.sources.length > 0}>
                <Show when={props.sources}>
                  {(sources) => (
                    <div class="flex items-center gap-1">
                      <span>{i18n("by", props.lang)}</span>
                      <Sources lang={props.lang} sources={sources()} />
                    </div>
                  )}
                </Show>
              </Show>
            </Match>
            <Match when={verified()}>
              {i18n("Information have been verified", props.lang)}
              <Show when={props.sources.length > 0}>
                <Show when={props.sources}>
                  {(sources) => (
                    <div class="flex items-center gap-1">
                      <span>{i18n("by", props.lang)}</span>
                      <Sources lang={props.lang} sources={sources()} />
                    </div>
                  )}
                </Show>
              </Show>
            </Match>
          </Switch>
        </Popover>
      </Match>

      <Match when={true}>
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
            <Show when={props.sources}>
              {(sources) => (
                <>
                  <span>{i18n("Information provided", props.lang)}</span>
                  <div class="flex items-center gap-1">
                    <span>{i18n("by", props.lang)}</span>
                    <Sources lang={props.lang} sources={sources()} />
                  </div>
                </>
              )}
            </Show>
          </Popover>
        </Show>
      </Match>
    </Switch>
  );
}

function Sources(props: { sources: SourceItem[]; lang: string }) {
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
        </div>
      )}
    </List>
  );
}
