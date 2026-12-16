import i18n from "@istrust/i18n";
import { For, Show, useContext } from "solid-js";
import { Dynamic } from "solid-js/web";
import { Slot } from "../../async";
import { EnvContext, EvidenceRow, EvidenceSource } from "../../evidence";
import { IconArrowDown } from "../../kit/icon";
import { IssueLink, IssueNote } from "../../kit/issue";
import { List } from "../../kit/list";
import type { BriefModel } from "../model/create";
import type { UnavailableError } from "../model/env";
import type { AnyItem, Section } from "../sections/section";
import { Frame } from "./frame";

// Any section: its items, under the reason why when this platform can't find
// what they show.
export function SectionView(props: { brief: BriefModel; section: Section }) {
  const env = useContext(EnvContext);

  return (
    <Frame
      title={props.section.title(env.lang)}
      overlay={
        <Show
          when={props.brief.unavailable(
            props.section.items.map((item) => item.shows),
          )}
        >
          {(error) => <Unavailable error={error()} />}
        </Show>
      }
    >
      <For each={props.section.items}>
        {(item) => <ItemView brief={props.brief} item={item} />}
      </For>
    </Frame>
  );
}

// Why the platform can't find what a section shows, as the app gave it: a
// link when it says where to get it, a note otherwise.
function Unavailable(props: { error: UnavailableError }) {
  const env = useContext(EnvContext);
  const text = () => i18n(props.error.description, env.lang);

  return (
    <Show when={props.error.link} fallback={<IssueNote>{text()}</IssueNote>}>
      {(link) => (
        <IssueLink href={`${env.base ?? ""}${link()}`}>
          {text()}
          <IconArrowDown />
        </IssueLink>
      )}
    </Show>
  );
}

// Any item: the findings of its key, each marked by the item's rules and with
// its sources.
function ItemView(props: { brief: BriefModel; item: AnyItem }) {
  const env = useContext(EnvContext);
  const title = () => props.item.title(env.lang);
  const findings = () => props.brief.arrived().get(props.item.shows);

  return (
    <div
      data-testid={props.item.testid}
      class="relative flex items-center gap-2"
    >
      <div title={title()}>
        <Dynamic component={props.item.Icon} finding={findings().at(0)} />
      </div>
      <Slot
        base={env.base}
        lang={env.lang}
        description={
          <Show when={props.item.Description} fallback={title()}>
            <Dynamic component={props.item.Description} />
          </Show>
        }
        checks={props.brief.states(props.item.shows)}
      >
        <List
          each={findings()}
          suffix={(finding) => (
            <EvidenceSource
              finding={finding}
              owner={props.item.shows.subject === "owner"}
            />
          )}
        >
          {(finding, index) => (
            <EvidenceRow finding={finding} rules={props.item.rules}>
              <Dynamic
                component={props.item.Content}
                finding={finding}
                index={index}
              />
            </EvidenceRow>
          )}
        </List>
      </Slot>
    </div>
  );
}
