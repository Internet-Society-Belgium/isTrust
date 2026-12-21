import type * as lookup from "@istrust/lookup";
import { createMemo, createUniqueId, For, Show, useContext } from "solid-js";
import { Dynamic } from "solid-js/web";
import { item_state, Slot, type CheckState } from "../../async";
import { EnvContext, EvidenceRow, EvidenceSource } from "../../evidence";
import {
  Issue,
  IssueGetButton,
  IssueGetLink,
  IssueNote,
} from "../../kit/issue";
import { List } from "../../kit/list";
import type { BriefModel } from "../model/create";
import type { UnavailableError } from "../model/env";
import { cover, covers, type AnyItem, type Section } from "../sections/section";
import { Frame } from "./frame";

// Any section: its items, and over them what keeps them from their data
// (ADR-0006). Rows next to each other kept by the same error share one cover,
// a grid item spanning them, so the rows stay in place as checks arrive.
export function SectionView(props: { brief: BriefModel; section: Section }) {
  const env = useContext(EnvContext);
  // Each row's id, so a cover can name the rows it stands for.
  const id = createUniqueId();
  const row_id = (index: number) => `${id}-${String(index)}`;
  const rows_of = (run: { from: number; to: number }) =>
    Array.from({ length: run.to - run.from + 1 }, (_, i) =>
      row_id(run.from + i),
    ).join(" ");

  const runs = createMemo(() =>
    covers(
      props.section.items.map((item) =>
        cover(props.section, props.brief.item(item.shows).checks),
      ),
    ),
  );

  return (
    <Frame title={props.section.title(env.lang)}>
      {/* A cover's mask starts after the rows' icon (1em, then gap-2), so the
          icons show what is behind it. */}
      <div class="grid grid-cols-1 [--issue-inset:calc(1em+0.5rem)]">
        <For each={props.section.items}>
          {(item, index) => {
            const view = props.brief.item(item.shows);
            return (
              <ItemView
                id={row_id(index())}
                item={item}
                findings={view.findings}
                checks={view.checks}
                row={index() + 1}
              />
            );
          }}
        </For>
        <For each={runs()}>
          {(run) => (
            <div
              class="relative"
              style={{
                "grid-column": "1",
                "grid-row-start": String(run.from + 1),
                "grid-row-end": String(run.to + 2),
              }}
            >
              <Show
                when={run.error.name === "UnavailableError"}
                fallback={
                  <Issue
                    base={env.base}
                    lang={env.lang}
                    error={run.error}
                    check={run.check}
                    describedby={rows_of(run)}
                  />
                }
              >
                <Unavailable
                  error={run.error as UnavailableError}
                  describedby={rows_of(run)}
                />
              </Show>
            </div>
          )}
        </For>
      </div>
    </Frame>
  );
}

// Why the app can't find what a section shows, as the app gave it: a link
// when it says where to get it, a button when the app can get it on a click,
// a note otherwise.
function Unavailable(props: { error: UnavailableError; describedby: string }) {
  const env = useContext(EnvContext);

  return (
    <Show
      when={props.error.remedy}
      fallback={<IssueNote>{props.error.description}</IssueNote>}
    >
      {(remedy) => {
        const given = remedy();
        return "link" in given ? (
          <IssueGetLink
            href={`${env.base ?? ""}${given.link}`}
            describedby={props.describedby}
          >
            {props.error.description}
          </IssueGetLink>
        ) : (
          <IssueGetButton
            onClick={given.action}
            describedby={props.describedby}
          >
            {props.error.description}
          </IssueGetButton>
        );
      }}
    </Show>
  );
}

// Any item: the findings of its key, each marked by the item's rules and with
// its sources, in the state of the checks that declare the key.
function ItemView(props: {
  id: string;
  item: AnyItem;
  findings: lookup.Finding<unknown>[];
  checks: CheckState[];
  row: number;
}) {
  const env = useContext(EnvContext);
  const title = () => props.item.title(env.lang);
  const state = createMemo(() => item_state(props.checks));

  return (
    <div
      id={props.id}
      data-testid={props.item.testid}
      class="relative flex items-center gap-2"
      style={{ "grid-column": "1", "grid-row": String(props.row) }}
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
        state={state()}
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
            <EvidenceRow
              finding={finding()}
              all={props.findings}
              rules={props.item.rules}
            >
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
