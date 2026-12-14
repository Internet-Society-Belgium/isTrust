import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { For, JSX, Show, Suspense } from "solid-js";
import { Banner } from "../kit/banner";
import { Source } from "../kit/source";
import { banners, BANNERS, RowRuleId, ROWS, Tone } from "./placement";

// The banners for one check's findings.
export function AlertBanners(props: { lang: string; found?: lookup.Findings }) {
  const statements = () =>
    props.found === undefined
      ? []
      : rules.evaluate(props.found, { now: new Date() });

  return (
    <Suspense>
      <For each={banners(statements())}>
        {(banner) => {
          const style = BANNERS[banner.rule];
          return (
            <Banner type={style.type}>
              {style.text(props.lang)}
              <For each={banner.statements}>
                {(statement) => (
                  <Source
                    lang={props.lang}
                    sources={statement.finding.sources}
                    owner={rules.rules[banner.rule].reads.subject === "owner"}
                    type={style.type}
                  />
                )}
              </For>
            </Banner>
          );
        }}
      </For>
    </Suspense>
  );
}

const TEXT: Record<Tone, string> = {
  good: "text-good",
  warning: "text-warning",
  bad: "text-bad",
};

// A finding's row, with the alert of the first of `rules` that fires on it.
export function AlertRow(props: {
  lang: string;
  finding: lookup.Finding<unknown>;
  rules: RowRuleId[];
  children: JSX.Element;
}) {
  const alert = () => {
    const rule = props.rules.find((rule) =>
      rules.fires(rule, props.finding, { now: new Date() }),
    );
    if (rule === undefined) return;
    const { type, ...alert } = ROWS[rule](props.lang);
    return { ...alert, class: type === undefined ? undefined : TEXT[type] };
  };

  return (
    <Show when={alert()} fallback={props.children}>
      {(alert) => (
        <div class={alert().class} title={alert().title}>
          {alert().text ?? props.children}
        </div>
      )}
    </Show>
  );
}
