import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { createContext, For, JSX, Show, useContext } from "solid-js";
import { Banner } from "../kit/banner";
import { Source } from "../kit/source";
import { labels, messages, Tone, tone } from "./messages";
import { BANNER_RULES, REPLACES, RowRuleId } from "./placement";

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
            <Banner type={tone(rule) ?? "warning"}>
              {messages[rule](env.lang)}
              <For each={findings()}>
                {(finding) => (
                  <EvidenceSource
                    finding={finding}
                    owner={rules.rules[rule].reads.subject === "owner"}
                    type={tone(rule)}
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

const TEXT: Record<Tone, string> = {
  good: "text-good",
  warning: "text-warning",
  bad: "text-bad",
};

// A finding's row, with the message of the first of `rules` that fires on it.
export function EvidenceRow(props: {
  finding: lookup.Finding<unknown>;
  rules?: RowRuleId[];
  children: JSX.Element;
}) {
  const env = useContext(EnvContext);
  const evidence = () => {
    const rule = props.rules?.find((rule) =>
      rules.fires(rule, props.finding, { now: new Date() }),
    );
    if (rule === undefined) return;
    const color = tone(rule);
    const message = messages[rule](env.lang);
    const replaces = REPLACES.includes(rule);
    return {
      class: color === undefined ? undefined : TEXT[color],
      title: replaces ? undefined : message,
      text: replaces ? message : undefined,
    };
  };

  return (
    <Show when={evidence()} fallback={props.children}>
      {(evidence) => (
        <div class={evidence().class} title={evidence().title}>
          {evidence().text ?? props.children}
        </div>
      )}
    </Show>
  );
}
