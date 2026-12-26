import type { BriefModel } from "@/brief/model/create";
import { For, Show } from "solid-js";
import { Frame } from "./frame";

// What each check found, as it returned it.
export function BriefDebug(props: { brief: BriefModel }) {
  return (
    <Frame title="Debug">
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
    </Frame>
  );
}
