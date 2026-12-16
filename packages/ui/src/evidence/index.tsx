import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { createContext, For, JSX, Show, useContext } from "solid-js";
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

// What every evidence component needs: the user's language, and the base URL for
// links back to the website.
export const EnvContext = createContext<{ lang: string; base?: string }>({
  lang: "en",
});

// Where a finding comes from, with its labels.
export function EvidenceSource(props: {
  finding: lookup.Finding<unknown, lookup.OwnerSource>;
  // A claim about the owner: shows how far each source verified it.
  owner?: boolean;
  type?: Tone;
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
          rules.fired(rule, props.found, { now: new Date() });
        return (
          <Show when={findings().length > 0}>
            <Banner type={EVIDENCE[rule].tone}>
              {EVIDENCE[rule].message(env.lang)}
              <For each={findings()}>
                {(finding) => (
                  <EvidenceSource
                    finding={finding}
                    owner={rules.rules[rule].reads.subject === "owner"}
                    type={EVIDENCE[rule].tone}
                  />
                )}
              </For>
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
// in colour, explaining the value on hover or replacing it as the text.
export function EvidenceRow(props: {
  finding: lookup.Finding<unknown>;
  rules?: RowRuleId[];
  children: JSX.Element;
}) {
  const env = useContext(EnvContext);
  const rule = () =>
    props.rules?.find((rule) =>
      rules.fires(rule, props.finding, { now: new Date() }),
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
