import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { createContext, For, Index, JSX, Show, useContext } from "solid-js";
import { Banner } from "../kit/banner";
import { after_mount } from "../kit/motion";
import { Source } from "../kit/source";
import { Tip } from "../kit/tip";
import { BANNER_RULES, RowRuleId, statement, STATEMENTS } from "./rules";

export type { RowRuleId };

// What every evidence component needs: the user's language, the base URL for
// links back to the website, and what the rules are tested against, one for
// the whole brief.
export interface EvidenceEnv {
  lang: string;
  base?: string;
  context: () => rules.Context;
}

export const EnvContext = createContext<EvidenceEnv>({
  lang: "en",
  context: () => ({ now: new Date() }),
});

// Where a finding comes from.
export function EvidenceSource(props: {
  finding: lookup.Finding<unknown, lookup.OwnerSource>;
  // Said under each source.
  note?: string;
  category?: Exclude<rules.RuleCategory, "neutral">;
}) {
  const env = useContext(EnvContext);
  // The sources that verified it come first. Only a CA verifies, and only a
  // claim about the owner; it counts as the rules count it: only for the
  // current owner.
  const verified = (source: lookup.OwnerSource) =>
    rules.current(source, env.context());
  return (
    <Source
      lang={env.lang}
      sources={props.finding.sources}
      verified={verified}
      note={props.note}
      category={props.category}
    />
  );
}

// The banners for the findings that have arrived: one per rule that fires, with
// the sources of each finding it fires on.
export function EvidenceBanners(props: { found: lookup.Findings }) {
  const env = useContext(EnvContext);
  // A banner there from the start (findings already known) just shows; one
  // whose findings come in later arrives.
  const arrived = after_mount();

  return (
    <For each={BANNER_RULES}>
      {(rule) => {
        const findings = () =>
          rules.findings_fired_on(rule, props.found, env.context());
        return (
          <Show when={findings().length > 0}>
            <Banner category={rules.rules[rule].category} arrives={arrived()}>
              {STATEMENTS[rule].text(env.lang)}
              <Index each={findings()}>
                {(finding) => (
                  <EvidenceSource
                    finding={finding()}
                    category={rules.rules[rule].category}
                  />
                )}
              </Index>
            </Banner>
          </Show>
        );
      }}
    </For>
  );
}

// The colour of a rule's category. Written out in full, so Tailwind finds the
// classes.
const TEXT: Record<rules.RuleCategory, string | undefined> = {
  positive: "text-positive",
  caution: "text-caution",
  negative: "text-negative",
  neutral: undefined,
};

// A finding's row, with the statement of the first of `rules` that fires on
// it: in colour, explaining the value in a tip or replacing it.
export function EvidenceRow(props: {
  finding: lookup.Finding<unknown>;
  all: lookup.Finding<unknown>[];
  rules?: RowRuleId[];
  children: JSX.Element;
}) {
  const env = useContext(EnvContext);
  const rule = () =>
    props.rules?.find((rule) =>
      rules.fires(rule, props.finding, env.context(), props.all),
    );

  return (
    <Show when={rule()} fallback={props.children}>
      {(rule) => {
        const entry = () => statement(rule());
        const colour = () => TEXT[rules.rules[rule()].category];
        const text = () => entry().text(env.lang);
        return (
          <Show
            when={entry().show === "hover"}
            fallback={
              <div class={colour()}>
                {entry().show === "text" ? text() : props.children}
              </div>
            }
          >
            <Tip
              content={text()}
              tap
              focusable
              class={`block cursor-help ${colour() ?? ""}`}
            >
              {props.children}
            </Tip>
          </Show>
        );
      }}
    </Show>
  );
}
