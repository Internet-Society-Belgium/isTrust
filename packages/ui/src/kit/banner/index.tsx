import { JSX, Match, Switch } from "solid-js";
import { IconAlert, IconThumbsDown, IconThumbsUp } from "../icon";

// A message above the brief, coloured by its tone.
export function Banner(props: {
  type: "good" | "warning" | "bad";
  children: JSX.Element;
}) {
  return (
    <div
      data-testid="banner"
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
