import type { RuleCategory } from "@istrust/rules";
import { JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import { CATEGORY_TEXT } from "../category";
import { IconAlert, IconThumbsDown, IconThumbsUp } from "../icon";

// Its background and border, with its category's text colour. Written out in
// full, so Tailwind finds the classes.
const CATEGORY = {
  positive: { class: "bg-positive/10 border-positive/25", Icon: IconThumbsUp },
  caution: { class: "bg-caution/10 border-caution/25", Icon: IconAlert },
  negative: {
    class: "bg-negative/10 border-negative/25",
    Icon: IconThumbsDown,
  },
};

// A message above the brief, coloured by its rule's category. When it `arrives` (rather
// than being there from the start), it opens its own space, so what is below
// glides down instead of jumping; for users who ask for less motion, it fades.
export function Banner(props: {
  category: Exclude<RuleCategory, "neutral">;
  arrives?: boolean;
  children: JSX.Element;
}) {
  return (
    <div
      data-testid="banner"
      data-type={props.category}
      class="mb-2 grid grid-rows-[1fr]"
      classList={{
        "motion-safe:animate-open motion-reduce:animate-fade-in": props.arrives,
      }}
    >
      {/* The row that opens clips what it holds while it is smaller. */}
      <div class="flex min-h-0 items-center justify-center overflow-hidden">
        <div
          class={`${CATEGORY[props.category].class} ${CATEGORY_TEXT[props.category] ?? ""} rounded-lg border px-2.5 py-1.5`}
        >
          <div class="flex items-center justify-center gap-0.5">
            <div class="p-1">
              <Dynamic component={CATEGORY[props.category].Icon} />
            </div>

            {props.children}
          </div>
        </div>
      </div>
    </div>
  );
}
