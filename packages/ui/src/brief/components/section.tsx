import type * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { createMemo, For, Show, useContext } from "solid-js";
import { Dynamic } from "solid-js/web";
import {
  item_state,
  Slot,
  verification_state,
  VerificationMark,
  VerificationNotice,
  type CheckState,
} from "../../async";
import { EnvContext, EvidenceRow, EvidenceSource } from "../../evidence";
import { Issue, IssueGetLink, IssueNote } from "../../kit/issue";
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
                  />
                }
              >
                <Unavailable error={run.error as UnavailableError} />
              </Show>
            </div>
          )}
        </For>
      </div>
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
  row: number;
}) {
  const env = useContext(EnvContext);
  const title = () => props.item.title(env.lang);
  const state = createMemo(() => item_state(props.checks));
  const owner = () => props.item.shows.subject === "owner";

  return (
    <div
      data-testid={props.item.testid}
      class="relative flex items-center gap-2"
      style={{ "grid-column": "1", "grid-row": String(props.row) }}
    >
      {/* Above a cover's mask (z-1), so it still shows what is behind it. */}
      <div title={title()} class="relative z-2">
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
            <Show
              when={owner()}
              fallback={
                <EvidenceSource
                  finding={finding()}
                  note={props.item.sourceNote?.(env.lang)}
                />
              }
            >
              <OwnerSource finding={finding()} checks={props.checks} />
            </Show>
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

// The sources of a value about the owner, opened by how far it is verified
// for the current owner: verified by a source, verified by a CA before the
// domain's registration, or, from the checks that could verify it, still being
// checked, only declared, or not checked because the check failed. A CA's
// verification waits for the registration date it is compared with
// (ADR-0002).
function OwnerSource(props: {
  finding: lookup.Finding<unknown, lookup.OwnerSource>;
  checks: CheckState[];
}) {
  const env = useContext(EnvContext);
  const ctx = createMemo(() => env.context());
  const state = () =>
    verification_state(rules.standing(props.finding, ctx()), props.checks);

  return (
    <EvidenceSource
      finding={props.finding}
      trigger={<VerificationMark state={state()} lang={env.lang} />}
      heading={
        <VerificationNotice
          state={state()}
          lang={env.lang}
          base={env.base}
          undated={rules.uncompared(props.finding, ctx())}
        />
      }
    />
  );
}
