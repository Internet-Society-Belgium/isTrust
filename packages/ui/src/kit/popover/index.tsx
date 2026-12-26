import { createOverlay } from "@/kit/dom/overlay";
import { Slider } from "@/kit/slider";
import { Tip } from "@/kit/tip";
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
  triggerClass?: string;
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
    arrow.style.top = at.below ? `-${ARROW_HEIGHT.toString()}px` : "100%";
    arrow.style.transform = `rotate(${at.below ? "180" : "0"}deg)`;
    panel.style.opacity = "1";
  });

  return (
    <>
      {/* No tip over its own open popover. */}
      <Tip content={props.label} kind="control" disabled={open()} class="flex">
        <button
          ref={trigger}
          onClick={() => setOpen(!open())}
          aria-label={props.label}
          aria-haspopup="dialog"
          aria-expanded={open()}
          aria-controls={open() ? id : undefined}
          class={`${props.triggerClass !== undefined ? props.triggerClass : ""} rounded-full p-1 transition-colors`}
        >
          {props.trigger}
        </button>
      </Tip>

      {/* In the top layer while open; the page's overlays close it, not the
          browser (`manual`). Always there, so it is in the page when the
          overlay shows it; its content only while open. Right after the
          button: Tab goes from it into the content, and on past it. It
          inherits what it sits in (a rule's colour): it sets its own. */}
      <div
        ref={box}
        popover="manual"
        class="fixed inset-auto m-0 overflow-visible border-0 bg-transparent p-0 text-left text-base leading-normal font-normal tracking-normal whitespace-normal text-slate-900 normal-case not-italic"
      >
        <Show when={open()}>
          <div
            ref={panel}
            class="relative w-max transition-opacity motion-reduce:transition-none"
            style={{ opacity: "0" }}
          >
            <div
              ref={content}
              id={id}
              role="dialog"
              aria-label={props.label}
              class="bg-popover ring-accented w-max max-w-[min(17.5rem,calc(100vw-40px))] min-w-30 [scrollbar-width:none] overflow-y-auto overscroll-contain rounded-xl shadow-xl ring outline-none forced-colors:border forced-colors:border-[CanvasText] [&::-webkit-scrollbar]:hidden"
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
              <svg
                width={`${ARROW_WIDTH.toString()}px`}
                height={`${ARROW_HEIGHT.toString()}px`}
                viewBox="0 0 255 127.5"
              >
                <path
                  d="M 0,0 L 97.5,97.5 Q 127.5,127.5 157.5,97.5 L 255,0"
                  class="fill-popover stroke-accented"
                  stroke-width="20"
                  stroke-linejoin="round"
                />
              </svg>
            </div>

            <Slider
              axis="y"
              scroller={() => content}
              area={() => panel}
              rounded
            />
          </div>
        </Show>
      </div>
    </>
  );
}
