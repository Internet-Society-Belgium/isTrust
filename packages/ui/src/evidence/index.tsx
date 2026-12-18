import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { createContext, For, Index, JSX, Show, useContext } from "solid-js";
import { Banner } from "../kit/banner";
import { Source } from "../kit/source";
import {
  BANNER_RULES,
  EVIDENCE,
  evidence,
  labels,
  RowRuleId,
  Tone,
} from "./rules";

export type { RowRuleId };

// What every evidence component needs: the user's language, the base URL for
// links back to the website, and the date the rules are tested against, one
// for the whole brief.
export interface EvidenceEnv {
  lang: string;
  base?: string;
  now: () => Date;
  // When the domain was registered: `pending` while whois may still say.
  registered: () => rules.Context["registered"];
}

export const EnvContext = createContext<EvidenceEnv>({
  lang: "en",
  now: () => new Date(),
  registered: () => undefined,
});

// What the rules are tested against, from the env.
export const rule_context = (env: EvidenceEnv): rules.Context => ({
  now: env.now(),
  registered: env.registered(),
});

// Where a finding comes from, with its labels. `trigger` and `heading` replace
// the info icon and head the sources (a value's verification, from `brief`).
export function EvidenceSource(props: {
  finding: lookup.Finding<unknown, lookup.OwnerSource>;
  // A claim about the owner: shows how far each source verified it.
  owner?: boolean;
  type?: Tone;
  trigger?: JSX.Element;
  heading?: JSX.Element;
}) {
  const env = useContext(EnvContext);
  return (
    <Source
      lang={env.lang}
      sources={props.finding.sources}
      labels={props.finding.labels?.map((label) => ({
        name: labels[label.id](env.lang),
        source: label.source,
      }))}
      owner={props.owner}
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

  return (
    <For each={BANNER_RULES}>
      {(rule) => {
        const findings = () =>
          rules.fired(rule, props.found, rule_context(env));
        return (
          <Show when={findings().length > 0}>
            <Banner type={EVIDENCE[rule].tone}>
              {EVIDENCE[rule].message(env.lang)}
              <Index each={findings()}>
                {(finding) => (
                  <EvidenceSource
                    finding={finding()}
                    owner={rules.rules[rule].reads.subject === "owner"}
                    type={EVIDENCE[rule].tone}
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

// A finding's row, with the message of the first of `rules` that fires on it:
// in colour, explaining the value on hover or replacing it as the text. `all`
// is every finding of the key, for the rules that compare them.
export function EvidenceRow(props: {
  finding: lookup.Finding<unknown>;
  all: lookup.Finding<unknown>[];
  rules?: RowRuleId[];
  children: JSX.Element;
}) {
  const env = useContext(EnvContext);
  const rule = () =>
    props.rules?.find((rule) =>
      rules.fires(rule, props.finding, rule_context(env), props.all),
    );

  return (
    <Show when={rule()} fallback={props.children}>
      {(rule) => {
        const entry = () => evidence(rule());
        const message = () => entry().message(env.lang);
        return (
          <div
            class={tone_class(entry().tone)}
            title={entry().show === "hover" ? message() : undefined}
          >
            {entry().show === "text" ? message() : props.children}
          </div>
        );
      }}
    </Show>
  );
}
