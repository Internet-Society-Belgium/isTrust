import { For, JSX, Show } from "solid-js";
import { EnvContext, EvidenceBanners } from "../evidence";
import { HeaderDomain } from "../kit/header";
import type { Brief as BriefModel } from "./create";
import { Domain } from "./domain";
import { Owner } from "./owner";
import { Section } from "./section";
import { Visit } from "./visit";

export type { Cache, Finding } from "@istrust/lookup";
export { createBrief, type BriefEnv } from "./create";

// All the evidence about one domain. `children` follow the sections.
export function Brief(props: {
  brief: BriefModel;
  // Why the visits can't be shown, where the platform doesn't give them.
  visitsUnavailable: string;
  children?: JSX.Element;
}) {
  return (
    <EnvContext.Provider
      value={{
        get lang() {
          return props.brief.env.lang;
        },
        get base() {
          return props.brief.env.base;
        },
      }}
    >
      <HeaderDomain
        base={props.brief.env.base}
        lang={props.brief.env.lang}
        domain={props.brief.domain()}
      />

      <EvidenceBanners found={props.brief.arrived()} />

      <div class="flex flex-col gap-1">
        <Owner brief={props.brief} />
        <Domain brief={props.brief} />
        <Visit brief={props.brief} unavailable={props.visitsUnavailable} />

        {props.children}
      </div>
    </EnvContext.Provider>
  );
}

// What each check found, as it returned it.
export function BriefDebug(props: { brief: BriefModel }) {
  return (
    <Section title="Debug">
      <For each={props.brief.runs}>
        {(run) => (
          <details>
            <summary>{run.check.id} raw data</summary>
            <Show when={run.found()}>
              {(found) => (
                <pre class="overflow-scroll">
                  {JSON.stringify(found(), undefined, 2)}
                </pre>
              )}
            </Show>
          </details>
        )}
      </For>
    </Section>
  );
}
