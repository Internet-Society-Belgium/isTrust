import { EnvContext, EvidenceRow, EvidenceSource } from "@/brief/evidence";
import type { BriefModel } from "@/brief/model/create";
import {
  cover,
  covers,
  type AnyItem,
  type Section,
} from "@/brief/sections/section";
import { item_state, Slot, type CheckState } from "@/brief/state";
import { List } from "@/kit/list";
import { Tip } from "@/kit/tip";
import { Issue } from "@/shell/issue";
import type * as lookup from "@istrust/lookup";
import { createMemo, For, Show, useContext } from "solid-js";
import { Dynamic } from "solid-js/web";
import { Frame } from "./frame";

// Any section: its items, and over them what keeps them from their data
// (ADR-0006). Rows next to each other kept by the same error share one cover,
// a grid item spanning them, so the rows stay in place as checks arrive.
export function SectionView(props: { brief: BriefModel; section: Section }) {
  const env = useContext(EnvContext);

  const runs = createMemo(() =>
    covers(
      props.section.items.map((item) =>
        cover(props.section, props.brief.item(item.shows).checks),
      ),
    ),
  );

  return (
    <Frame title={props.section.title(env.lang)}>
      <div class="grid grid-cols-1">
        <For each={props.section.items}>
          {(item, index) => {
            const view = props.brief.item(item.shows);
            return (
              <ItemView
                item={item}
                findings={view.findings}
                checks={view.checks}
                row={index() + 1}
                now={props.brief.now()}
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
              <Issue
                app={env.app}
                lang={env.lang}
                error={run.error}
                check={run.check}
              />
            </div>
          )}
        </For>
      </div>
    </Frame>
  );
}

// Any item: the findings of its key, each marked by the item's rules and with
// its sources, in the state of the checks that declare the key.
function ItemView(props: {
  item: AnyItem;
  findings: lookup.Finding<unknown>[];
  checks: CheckState[];
  row: number;
  now: Date;
}) {
  const env = useContext(EnvContext);
  const title = () => props.item.title(env.lang);
  const state = createMemo(() => item_state(props.checks));

  return (
    <div
      data-testid={props.item.testid}
      class="relative flex items-center gap-2"
      style={{ "grid-column": "1", "grid-row": String(props.row) }}
    >
      {/* Above a cover's mask (z-1), so it still shows what is behind it. */}
      <Tip content={title()} kind="label" class="relative z-2">
        <Dynamic component={props.item.Icon} finding={props.findings.at(0)} />
      </Tip>
      {/* `async` builds on `kit` only (ADR-0006), so `Slot` takes the env as
          props, not from `EnvContext`. */}
      <Slot
        app={env.app}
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
              note={props.item.sourceNote?.(env.lang)}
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
                now={props.now}
              />
            </EvidenceRow>
          )}
        </List>
      </Slot>
    </div>
  );
}
