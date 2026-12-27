import { createOverlay } from "@/kit/dom/overlay";
import { max_width } from "@/kit/dom/place";
import { Slider } from "@/kit/slider";
import {
  createEffect,
  createSignal,
  createUniqueId,
  JSX,
  Show,
} from "solid-js";

const MARGIN = 20;
const ARROW_WIDTH = 16;
const ARROW_HEIGHT = 8;
const ARROW_INSET = 10;
const BUTTON_GAP = 1;
// 15rem less its padding.
const MAX_HEIGHT = 236;

export function Popover(props: {
  trigger: JSX.Element;
  label: string;
  children: JSX.Element;
}) {
  const [open, setOpen] = createSignal<boolean>(false);
  const id = createUniqueId();

  let trigger!: HTMLButtonElement;
  let box!: HTMLDivElement;
  let panel!: HTMLDivElement;
  let arrow!: HTMLDivElement;
  let content!: HTMLDivElement;

  const placed = createOverlay(open, {
    trigger: () => trigger,
    box: () => box,
    area: () => content,
    placement: {
      margin: MARGIN,
      gap: ARROW_HEIGHT + BUTTON_GAP,
      centre: "window",
      arrow: { width: ARROW_WIDTH, inset: ARROW_INSET },
    },
    // Read without writing: a write would reset where it was scrolled to.
    size: () => ({
      width: panel.offsetWidth,
      height: Math.min(
        content.scrollHeight + content.offsetHeight - content.clientHeight,
        MAX_HEIGHT,
      ),
    }),
    close: (reason) => {
      const focus_in = content.contains(document.activeElement);
      setOpen(false);
      if (reason === "escape" && focus_in) trigger.focus();
    },
  });

  createEffect(() => {
    const at = placed();
    if (at === undefined) return;
    content.style.maxHeight = `${at.height.toString()}px`;
    arrow.style.left = `${(at.arrow - at.x).toString()}px`;
    arrow.style.top = at.below
      ? `-${ARROW_HEIGHT.toString()}px`
      : "calc(100% - 1px)";
    arrow.style.transform = `rotate(${at.below ? "180" : "0"}deg)`;
    panel.style.opacity = "1";
  });

  return (
    <>
      <button
        ref={trigger}
        onClick={() => setOpen(!open())}
        aria-label={props.label}
        aria-haspopup="dialog"
        aria-expanded={open()}
        aria-controls={open() ? id : undefined}
        // Its own text colour at 10%: right on any background.
        class="flex rounded-full p-1 transition-colors hover:bg-current/10"
      >
        {props.trigger}
      </button>

      {/* Right after the button, so Tab goes into it; the page's overlays close it (`manual`). */}
      <div
        ref={box}
        popover="manual"
        class="fixed inset-auto m-0 overflow-visible border-0 bg-transparent p-0 text-left text-base/normal font-normal tracking-normal whitespace-normal text-foreground normal-case not-italic"
      >
        <Show when={open()}>
          <div
            ref={panel}
            class="relative w-max transition-opacity"
            style={{ opacity: "0" }}
          >
            <div
              ref={content}
              id={id}
              role="dialog"
              aria-label={props.label}
              style={{ "max-width": max_width(17.5, MARGIN) }}
              class="scrollbar-hidden w-max min-w-30 overflow-y-auto overscroll-contain rounded-xl bg-popover shadow-xl ring ring-accented outline-none edge-forced"
              tabIndex={-1}
            >
              {/* What it scrolls, one box: the slider measures it. */}
              <div>{props.children}</div>
            </div>

            <div
              ref={arrow}
              // A box shadow would draw a rectangle, not the arrow.
              class="absolute flex drop-shadow-xl"
            >
              {/* Its fill reaches 1px into the panel, over the ring at any zoom; its outline ends in the ring. */}
              <svg
                width={`${ARROW_WIDTH.toString()}px`}
                height={`${(ARROW_HEIGHT + 1).toString()}px`}
                viewBox="0 0 16 9"
              >
                <path
                  d="M 0,0 L 0,1 L 6.1,7.1 Q 8,9 9.9,7.1 L 16,1 L 16,0 Z"
                  class="fill-popover"
                />
                <path
                  d="M 0.5,1.5 L 6.1,7.1 Q 8,9 9.9,7.1 L 15.5,1.5"
                  class="fill-none stroke-accented"
                  stroke-width="1.25"
                  stroke-linejoin="round"
                />
              </svg>
            </div>

            <Slider axis="y" scroller={() => content} area={() => panel} />
          </div>
        </Show>
      </div>
    </>
  );
}
