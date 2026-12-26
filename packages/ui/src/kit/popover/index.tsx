import { createSignal, createUniqueId, JSX, Show } from "solid-js";
import { createOverlay } from "../overlay";
import { place } from "../place";
import { Slider } from "../slider";
import { Tip } from "../tip";

// From the window's edges.
const MARGIN = 20;
const ARROW_WIDTH = 16;
const ARROW_HEIGHT = 8;
// The arrow stays this far inside the popover's sides.
const ARROW_INSET = 10;
// A pixel between the arrow and the button.
const BUTTON_GAP = 1;

export function Popover(props: {
  trigger: JSX.Element;
  triggerClass?: string;
  // Names the trigger, in its tip and for screen readers, and the dialog.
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

  // Under the button when it fits there or there is more room there, else
  // over it; centred in the window, moved toward the arrow to keep it over
  // the popover, and no taller than the room on its side.
  const place_popover = () => {
    content.style.maxHeight = "";
    const at = place(
      trigger.getBoundingClientRect(),
      { width: panel.offsetWidth, height: content.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
      {
        margin: MARGIN,
        gap: ARROW_HEIGHT + BUTTON_GAP,
        centre: "window",
        arrow: { width: ARROW_WIDTH, inset: ARROW_INSET },
      },
    );
    if (at.height < content.offsetHeight)
      content.style.maxHeight = `${at.height.toString()}px`;
    box.style.left = `${at.x.toString()}px`;
    box.style.top = `${at.y.toString()}px`;
    // Over the popover's edge, pointing at the button.
    arrow.style.left = `${(at.arrow - at.x).toString()}px`;
    arrow.style.top = at.below ? `-${ARROW_HEIGHT.toString()}px` : "100%";
    arrow.style.transform = `rotate(${at.below ? "180" : "0"}deg)`;
    panel.style.opacity = "1";
  };

  // While it is open, the page moves it and closes it: Escape and a press
  // elsewhere. As the browser's, it stays open when the focus leaves it, and
  // a tip in it keeps within its content.
  createOverlay(open, {
    trigger: () => trigger,
    box: () => box,
    area: () => content,
    place: place_popover,
    close: (reason) => {
      // Escape gives the focus in it back to the trigger.
      const focus_in = content.contains(document.activeElement);
      setOpen(false);
      if (reason === "escape" && focus_in) trigger.focus();
    },
  });

  return (
    <>
      {/* No tip over its own open popover. */}
      <Tip content={props.label} kind="control" disabled={open()} class="flex">
        <button
          ref={trigger}
          // As the browser's, the focus stays on the button.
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
              // Its scrollbar is the slider. High contrast drops the ring, a
              // shadow: a border draws its edge instead.
              class="ring-accented max-h-59 w-max max-w-[min(17.5rem,calc(100vw-40px))] min-w-30 [scrollbar-width:none] overflow-y-auto overscroll-contain rounded-xl shadow-xl ring outline-none forced-colors:border forced-colors:border-[CanvasText] [&::-webkit-scrollbar]:hidden"
              // A white background with a shadow on each edge that hides
              // content: white covers scroll with the content, the shadows
              // stay with the box.
              style={{
                background: `
                  linear-gradient(var(--color-popover) 40%, transparent) center top / 100% 28px no-repeat local,
                  linear-gradient(transparent, var(--color-popover) 60%) center bottom / 100% 28px no-repeat local,
                  linear-gradient(rgb(15 23 42 / 0.1), rgb(15 23 42 / 0)) center top / 100% 8px no-repeat scroll,
                  linear-gradient(rgb(15 23 42 / 0), rgb(15 23 42 / 0.1)) center bottom / 100% 8px no-repeat scroll,
                  var(--color-popover)`,
              }}
              tabIndex={-1}
            >
              {/* What it scrolls, one box: the slider measures it. */}
              <div>{props.children}</div>
            </div>

            <div
              ref={arrow}
              // A drop shadow follows the arrow's shape; a box shadow would
              // draw a rectangle.
              class="absolute flex drop-shadow-xl"
            >
              <svg
                width={`${ARROW_WIDTH.toString()}px`}
                height={`${ARROW_HEIGHT.toString()}px`}
                viewBox="0 0 255 127.5"
              >
                <path
                  // A curve at the point: a rounded tip.
                  d="M 0,0 L 97.5,97.5 Q 127.5,127.5 157.5,97.5 L 255,0"
                  class="fill-popover stroke-accented"
                  stroke-width="20"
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
