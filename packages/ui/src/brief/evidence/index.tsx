import type { BriefEnv } from "@/brief/env";
import { Banner } from "@/brief/parts/banner";
import { Source } from "@/brief/parts/source";
import { after_mount } from "@/kit/motion";
import { Tip } from "@/kit/tip";
import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { createContext, For, Index, JSX, Show, useContext } from "solid-js";
import { BANNER_RULES, RowRuleId, statement, STATEMENTS } from "./rules";

// Written out in full, so Tailwind finds the classes.
const TEXT: Partial<Record<rules.RuleCategory, string>> = {
  positive: "text-positive",
  caution: "text-caution",
  negative: "text-negative",
};

export type { RowRuleId };

export interface EvidenceEnv extends Pick<BriefEnv, "lang" | "app"> {
  context: () => rules.Context;
}

export const EnvContext = createContext<EvidenceEnv>({
  lang: "en",
  app: { name: "website" },
  context: () => ({ now: new Date() }),
});

export function EvidenceSource(props: {
  finding: lookup.Finding<unknown, lookup.OwnerSource>;
  note?: string;
}) {
  const env = useContext(EnvContext);
  const verified = (source: lookup.OwnerSource) =>
    rules.current(source, env.context());
  return (
    <Source
      lang={env.lang}
      sources={props.finding.sources}
      verified={verified}
      note={props.note}
    />
  );
}

export function EvidenceBanners(props: { found: lookup.Findings }) {
  const env = useContext(EnvContext);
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
                {(finding) => <EvidenceSource finding={finding()} />}
              </Index>
            </Banner>
          </Show>
        );
      }}
    </For>
  );
}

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
            when={entry().show === "tip"}
            fallback={
              <div class={colour()}>
                {entry().show === "text" ? text() : props.children}
              </div>
            }
          >
            <Tip
              content={text()}
              kind="toggletip"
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
