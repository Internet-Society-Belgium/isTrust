import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { createContext, For, Index, JSX, Show, useContext } from "solid-js";
import { Banner } from "../kit/banner";
import { after_mount } from "../kit/motion";
import { Source } from "../kit/source";
import { BANNER_RULES, RowRuleId, statement, STATEMENTS, Tone } from "./rules";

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

// Where a finding comes from, read in the env's language. `trigger` replaces
// the info icon and `heading` heads the sources (a value's verification, from
// `brief`).
export function EvidenceSource(props: {
  finding: lookup.Finding<unknown, lookup.OwnerSource>;
  // Said under each source.
  note?: string;
  type?: Tone;
  trigger?: JSX.Element;
  heading?: JSX.Element;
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
      type={props.type}
      trigger={props.trigger}
      heading={props.heading}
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
            <Banner type={STATEMENTS[rule].tone} arrives={arrived()}>
              {STATEMENTS[rule].text(env.lang)}
              <Index each={findings()}>
                {(finding) => (
                  <EvidenceSource
                    finding={finding()}
                    type={STATEMENTS[rule].tone}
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

// Written out in full, so Tailwind finds the classes.
const TEXT: Record<Tone, string> = {
  good: "text-good",
  warning: "text-warning",
  bad: "text-bad",
};

const tone_class = (tone?: Tone) =>
  tone === undefined ? undefined : TEXT[tone];

// A finding's row, with the statement of the first of `rules` that fires on
// it: in colour, explaining the value on hover or replacing it. `all` is every
// finding of the key, for the rules that compare them.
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
        const text = () => entry().text(env.lang);
        return (
          <div
            class={tone_class(entry().tone)}
            title={entry().show === "hover" ? text() : undefined}
          >
            {entry().show === "text" ? text() : props.children}
          </div>
        );
      }}
    </Show>
  );
}
