import i18n from "@istrust/i18n";
import type * as lookup from "@istrust/lookup";
import { createMemo, For, Show, useContext } from "solid-js";
import { Dynamic } from "solid-js/web";
import { Slot, type CheckState } from "../../async";
import { EnvContext, EvidenceRow, EvidenceSource } from "../../evidence";
import { IssueGetLink, IssueNote } from "../../kit/issue";
import { List } from "../../kit/list";
import type { BriefModel } from "../model/create";
import { unavailable_error, type UnavailableError } from "../model/env";
import {
  needs_extension,
  type AnyItem,
  type Section,
} from "../sections/section";
import { Frame } from "./frame";

// Any section: its items, under the reason why when this app lacks what
// they show. With no check for them, its items show as unavailable.
// When every item needs the extension, the section says so once.
export function SectionView(props: { brief: BriefModel; section: Section }) {
  const env = useContext(EnvContext);

  const all_need_extension = createMemo(
    () =>
      props.section.items.length > 0 &&
      props.section.items.every((item) =>
        needs_extension(props.brief.item(item.shows).checks),
      ),
  );
  const unavailable = () =>
    props.section.unavailable ??
    (all_need_extension()
      ? unavailable_error(
          i18n("Only available in the extension", env.lang),
          "#_get",
        )
      : undefined);

  return (
    <Frame
      title={props.section.title(env.lang)}
      overlay={
        <Show when={unavailable()}>
          {(error) => <Unavailable error={error()} />}
        </Show>
      }
    >
      <For each={props.section.items}>
        {(item) => {
          const view = props.brief.item(item.shows);
          return (
            <ItemView
              item={item}
              findings={view.findings}
              checks={view.checks}
              covered={all_need_extension()}
            />
          );
        }}
      </For>
    </Frame>
  );
}

// Why the app can't find what a section shows, as the app gave it: a
// link when it says where to get it, a note otherwise.
function Unavailable(props: { error: UnavailableError }) {
  const env = useContext(EnvContext);

  return (
    <Show
      when={props.error.link}
      fallback={<IssueNote>{props.error.description}</IssueNote>}
    >
      {(link) => (
        <IssueGetLink href={`${env.base ?? ""}${link()}`}>
          {props.error.description}
        </IssueGetLink>
      )}
    </Show>
  );
}

// Any item: the findings of its key, each marked by the item's rules and with
// its sources, in the state of the checks that declare the key.
function ItemView(props: {
  item: AnyItem;
  findings: lookup.Finding<unknown>[];
  checks: CheckState[];
  covered: boolean;
}) {
  const env = useContext(EnvContext);
  const title = () => props.item.title(env.lang);

  return (
    <div
      data-testid={props.item.testid}
      class="relative flex items-center gap-2"
    >
      <div title={title()}>
        <Dynamic component={props.item.Icon} finding={props.findings.at(0)} />
      </div>
      {/* `async` builds on `kit` only (ADR-0006), so `Slot` takes the env as
          props, not from `EnvContext`. */}
      <Slot
        base={env.base}
        lang={env.lang}
        description={
          <Show when={props.item.Description} fallback={title()}>
            <Dynamic component={props.item.Description} lang={env.lang} />
          </Show>
        }
        checks={props.checks}
        covered={props.covered}
      >
        <List
          each={props.findings}
          suffix={(finding) => (
            <EvidenceSource
              finding={finding()}
              owner={props.item.shows.subject === "owner"}
            />
          )}
        >
          {(finding, index) => (
            <EvidenceRow finding={finding()} rules={props.item.rules}>
              <Dynamic
                component={props.item.Content}
                finding={finding()}
                index={index}
                lang={env.lang}
              />
            </EvidenceRow>
          )}
        </List>
      </Slot>
    </div>
  );
}
