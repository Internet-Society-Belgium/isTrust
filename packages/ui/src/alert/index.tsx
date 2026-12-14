import * as lookup from "@istrust/lookup";
import * as rules from "@istrust/rules";
import { For, JSX, Match, Show, Suspense, Switch } from "solid-js";
import { IconAlert, IconThumbsDown, IconThumbsUp } from "../icon";
import { Source } from "../source";
import { banners, BANNERS, is_banner, ROWS, Tone } from "./placement";

// The banners for one check's findings.
export function AlertBanners(props: { lang: string; found?: lookup.Findings }) {
  const statements = () =>
    props.found === undefined
      ? []
      : rules.evaluate(props.found, { now: new Date() });

  // The findings a banner's statements are about.
  const findings = (statements: rules.Statement[]) =>
    statements.flatMap((statement) =>
      (
        (props.found?.get(statement.key) ??
          []) as lookup.OwnerFinding<unknown>[]
      ).filter((finding) => finding.value === statement.value),
    );

  return (
    <Suspense>
      <For each={banners(statements())}>
        {(banner) => {
          const style = BANNERS[banner.rule];
          return (
            <AlertBanner type={style.type}>
              {style.text(banner.params, props.lang)}
              <For each={findings(banner.statements)}>
                {(finding) => (
                  <Source
                    lang={props.lang}
                    finding={finding}
                    owner={banner.statements[0].key.subject === "owner"}
                    type={style.type}
                  />
                )}
              </For>
            </AlertBanner>
          );
        }}
      </For>
    </Suspense>
  );
}

function AlertBanner(props: {
  type: "good" | "warning" | "bad";
  children: JSX.Element;
}) {
  return (
    <div
      data-testid="alert-banner"
      data-type={props.type}
      class="mb-2 flex items-center justify-center"
    >
      <Switch>
        <Match when={props.type === "good"}>
          <div class="bg-good/10 border-good/25 text-good rounded-lg border px-2.5 py-1.5">
            <div class="flex items-center justify-center gap-0.5">
              <div class="p-1">
                <IconThumbsUp />
              </div>

              {props.children}
            </div>
          </div>
        </Match>
        <Match when={props.type === "warning"}>
          <div class="bg-warning/10 border-warning/25 text-warning rounded-lg border px-2.5 py-1.5">
            <div class="flex items-center justify-center gap-0.5">
              <div class="p-1">
                <IconAlert />
              </div>

              {props.children}
            </div>
          </div>
        </Match>
        <Match when={props.type === "bad"}>
          <div class="bg-bad/10 border-bad/25 text-bad rounded-lg border px-2.5 py-1.5">
            <div class="flex items-center justify-center gap-0.5">
              <div class="p-1">
                <IconThumbsDown />
              </div>

              {props.children}
            </div>
          </div>
        </Match>
      </Switch>
    </div>
  );
}

const TEXT: Record<Tone, string> = {
  good: "text-good",
  warning: "text-warning",
  bad: "text-bad",
};

// A finding's row, with the alert of the first row statement about it. `found`
// holds the findings the row reads; `only` limits the rules it shows.
export function AlertRow(props: {
  lang: string;
  found?: lookup.Findings;
  k: lookup.Key<unknown>;
  value: unknown;
  only?: rules.RuleId[];
  children: JSX.Element;
}) {
  const alert = () => {
    if (props.found === undefined) return;
    const statement = rules
      .evaluate(props.found, { now: new Date() })
      .find(
        ({ rule, key, value }) =>
          !is_banner(rule) &&
          (props.only?.includes(rule) ?? true) &&
          key.id === props.k.id &&
          value === props.value,
      );
    if (statement === undefined || is_banner(statement.rule)) return;
    const { type, ...alert } = ROWS[statement.rule](
      statement.params,
      props.lang,
    );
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
