import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { createContext, For, JSX, Show, Suspense, useContext } from "solid-js";
import { Banner } from "../kit/banner";
import { Source } from "../kit/source";
import { labels, messages, Tone, tone } from "./messages";
import { banners, REPLACES, RowRuleId } from "./placement";

// What every evidence component needs from the app: the user's language, and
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

// The banners for one check's findings.
export function EvidenceBanners(props: { found?: lookup.Findings }) {
  const env = useContext(EnvContext);
  const statements = () =>
    props.found === undefined
      ? []
      : rules.evaluate(props.found, { now: new Date() });

  return (
    <Suspense>
      <For each={banners(statements())}>
        {(banner) => (
          <Banner type={tone(banner.rule) ?? "warning"}>
            {messages[banner.rule](env.lang)}
            <For each={banner.statements}>
              {(statement) => (
                <EvidenceSource
                  finding={statement.finding}
                  owner={rules.rules[banner.rule].reads.subject === "owner"}
                  type={tone(banner.rule)}
                />
              )}
            </For>
          </Banner>
        )}
      </For>
    </Suspense>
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
