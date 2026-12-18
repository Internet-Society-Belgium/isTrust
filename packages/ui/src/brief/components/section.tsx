import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { For, Show, useContext } from "solid-js";
import { Dynamic } from "solid-js/web";
import {
  Slot,
  verification,
  VerificationMark,
  VerificationNotice,
  type CheckState,
} from "../../async";
import {
  EnvContext,
  EvidenceRow,
  EvidenceSource,
  rule_context,
} from "../../evidence";
import { IconArrowDown } from "../../kit/icon";
import { IssueLink, IssueNote } from "../../kit/issue";
import { List } from "../../kit/list";
import type { BriefModel } from "../model/create";
import type { UnavailableError } from "../model/env";
import type { AnyItem, Section } from "../sections/section";
import { Frame } from "./frame";

// Any section: its items, under the reason why when this platform lacks what
// they show. With no check for them, its items show as unavailable.
export function SectionView(props: { brief: BriefModel; section: Section }) {
  const env = useContext(EnvContext);

  return (
    <Frame
      title={props.section.title(env.lang)}
      overlay={
        <Show when={props.section.unavailable}>
          {(error) => <Unavailable error={error()} />}
        </Show>
      }
    >
      <For each={props.section.items}>
        {(item) => (
          <ItemView
            item={item}
            findings={props.brief.arrived().get(item.shows)}
            checks={props.brief.states(item.shows)}
          />
        )}
      </For>
    </Frame>
  );
}

// Why the platform can't find what a section shows, as the app gave it: a
// link when it says where to get it, a note otherwise.
function Unavailable(props: { error: UnavailableError }) {
  const env = useContext(EnvContext);

  return (
    <Show
      when={props.error.link}
      fallback={<IssueNote>{props.error.description}</IssueNote>}
    >
      {(link) => (
        <IssueLink href={`${env.base ?? ""}${link()}`}>
          {props.error.description}
          <IconArrowDown />
        </IssueLink>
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
}) {
  const env = useContext(EnvContext);
  const title = () => props.item.title(env.lang);
  const owner = () => props.item.shows.subject === "owner";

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
      >
        <List
          each={props.findings}
          suffix={(finding) => (
            <Show
              when={owner()}
              fallback={<EvidenceSource finding={finding()} />}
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
// for the current registrant: verified by a source, verified by a CA before the
// domain's registration, or, from the checks that could verify it, still being
// checked, only declared, or not checked because the check failed. A CA's
// verification waits for the registration date it is compared with
// (ADR-0002).
function OwnerSource(props: {
  finding: lookup.Finding<unknown, lookup.OwnerSource>;
  checks: CheckState[];
}) {
  const env = useContext(EnvContext);
  const state = () =>
    verification(
      rules.standing(props.finding, rule_context(env)),
      props.checks,
    );

  return (
    <EvidenceSource
      finding={props.finding}
      owner
      trigger={<VerificationMark state={state()} lang={env.lang} />}
      heading={
        <VerificationNotice
          state={state()}
          lang={env.lang}
          base={env.base}
          undated={rules.uncompared(props.finding, rule_context(env))}
        />
      }
    />
  );
}
