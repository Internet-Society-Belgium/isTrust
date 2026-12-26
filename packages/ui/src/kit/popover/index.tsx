import { createSignal, createUniqueId, JSX, Show } from "solid-js";
import { createOverlay } from "../overlay";
import { Tip } from "../tip";
import { ARROW_WIDTH, place_popover, shift_popover } from "./place";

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
  let layer!: HTMLDivElement;
  let container!: HTMLDivElement;
  let anchor!: HTMLDivElement;
  let content!: HTMLDivElement;

  const place = () => {
    const place = place_popover(
      trigger.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      content.offsetHeight,
    );
    const { align, box, arrow } = place;

    anchor.style.transform = `rotate(${align === "top" ? "0" : "180"}deg)`;
    anchor.style.left = `${arrow.x.toString()}px`;
    anchor.style.top = `${arrow.y.toString()}px`;

    container.style.left = `${box.x.toString()}px`;
    container.style.top = `${box.y.toString()}px`;
    container.style.width = `${box.width.toString()}px`;
    container.style.height = `${box.height.toString()}px`;
    container.style.alignItems = align === "top" ? "flex-end" : "flex-start";

    // Its layout width, which a shift doesn't change.
    const shift = shift_popover(place, content.offsetWidth);
    content.style.transform =
      shift === 0 ? "" : `translate(${shift.toString()}px, 0px)`;

    container.style.opacity = "1";
    anchor.style.opacity = "1";

    content.style.pointerEvents = "auto";
  };

  // While it is open, the page moves it and closes it: Escape and a press
  // elsewhere. As the browser's, it stays open when the focus leaves it, and
  // a tip in it keeps within its content, not the window its arrow needs.
  createOverlay(open, {
    trigger: () => trigger,
    box: () => layer,
    area: () => content,
    place,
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

      {/* The window, in the top layer while open; the page's overlays close
          it, not the browser (`manual`). Always there, so it is in the page
          when the overlay shows it; its content only while open. Right after
          the button: Tab goes from it into the content, and on past it. It
          inherits what it sits in (a rule's colour): it sets its own. */}
      <div
        ref={layer}
        popover="manual"
        class="pointer-events-none fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-left text-base leading-normal font-normal tracking-normal whitespace-normal text-slate-900 normal-case not-italic"
      >
        <Show when={open()}>
          <div
            ref={anchor}
            // A drop shadow follows the arrow's shape; a box shadow would
            // draw a rectangle.
            class="absolute drop-shadow-xl transition-opacity"
            style={{ opacity: "0", "z-index": 11 }}
          >
            <svg
              width={`${ARROW_WIDTH.toString()}px`}
              height="8px"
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

          <div
            ref={container}
            class="pointer-events-none absolute flex justify-center transition motion-reduce:transition-none"
            style={{ opacity: "0", "z-index": 10 }}
          >
            <div
              ref={content}
              id={id}
              role="dialog"
              aria-label={props.label}
              // High contrast drops the ring, a shadow: a border draws its
              // edge instead.
              class="ring-accented max-h-59 w-max max-w-[min(17.5rem,100%)] min-w-30 overflow-y-auto overscroll-contain rounded-xl shadow-xl ring outline-none forced-colors:border forced-colors:border-[CanvasText]"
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
              {props.children}
            </div>
          </div>
        </Show>
      </div>
    </>
  );
}
