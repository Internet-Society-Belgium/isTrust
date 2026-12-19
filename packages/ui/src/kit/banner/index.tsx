import { JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import { IconAlert, IconThumbsDown, IconThumbsUp } from "../icon";

// Written out in full, so Tailwind finds the classes.
const TONE = {
  good: {
    class: "bg-good/10 border-good/25 text-good",
    Icon: IconThumbsUp,
  },
  warning: {
    class: "bg-warning/10 border-warning/25 text-warning",
    Icon: IconAlert,
  },
  bad: {
    class: "bg-bad/10 border-bad/25 text-bad",
    Icon: IconThumbsDown,
  },
};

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
      <div class={`${TONE[props.type].class} rounded-lg border px-2.5 py-1.5`}>
        <div class="flex items-center justify-center gap-0.5">
          <div class="p-1">
            <Dynamic component={TONE[props.type].Icon} />
          </div>

          {props.children}
        </div>
      </div>
    </div>
  );
}
