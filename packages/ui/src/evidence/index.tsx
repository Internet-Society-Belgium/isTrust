import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import {
  createContext,
  createMemo,
  For,
  JSX,
  Show,
  useContext,
} from "solid-js";
import { Banner } from "../kit/banner";
import { Source } from "../kit/source";
import { labels, messages, Tone, tone } from "./messages";
import { banners, REPLACES, RowRuleId } from "./placement";

// What every evidence component needs: the user's language, and
// the base URL for links back to the website.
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

// The banners for the findings that have arrived.
export function EvidenceBanners(props: { found: lookup.Findings }) {
  const env = useContext(EnvContext);
  const shown = createMemo(() =>
    banners(rules.evaluate(props.found, { now: new Date() })),
  );
  const findings = (rule: rules.RuleId) =>
    shown()
      .filter((banner) => banner.rule === rule)
      .flatMap((banner) => banner.statements)
      .map((statement) => statement.finding);

  // Over rule IDs and findings, which keep their identity: a banner stays in
  // place when another check resolves.
  return (
    <For each={shown().map((banner) => banner.rule)}>
      {(rule) => (
        <Banner type={tone(rule) ?? "warning"}>
          {messages[rule](env.lang)}
          <For each={findings(rule)}>
            {(finding) => (
              <EvidenceSource
                finding={finding}
                owner={rules.rules[rule].reads.subject === "owner"}
                type={tone(rule)}
              />
            )}
          </For>
        </Banner>
      )}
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
  rules: RowRuleId[];
  children: JSX.Element;
}) {
  const env = useContext(EnvContext);
  const evidence = () => {
    const rule = props.rules.find((rule) =>
      rules.fires(rule, props.finding, { now: new Date() }),
    );
    if (rule === undefined) return;
    const color = tone(rule);
    const replaces = rule in REPLACES;
    const title = replaces ? REPLACES[rule] : rule;
    return {
      class: color === undefined ? undefined : TEXT[color],
      title: title === undefined ? undefined : messages[title](env.lang),
      text: replaces ? messages[rule](env.lang) : undefined,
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
