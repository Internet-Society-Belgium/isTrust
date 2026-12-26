/* global AbortController */
import {
  createEffect,
  createSignal,
  createUniqueId,
  JSX,
  onCleanup,
  Show,
} from "solid-js";
import { Portal } from "solid-js/web";
import { TAB_STOP } from "../focus";
import { open_overlay } from "../overlay";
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

  // Only while it is open, the page moves it and closes it: Escape and a
  // press elsewhere (an overlay). As the browser's, it stays open when the
  // focus leaves it.
  createEffect(() => {
    if (!open()) return;
    const overlay = open_overlay({
      anchor: trigger,
      contains: (node) =>
        node instanceof Node &&
        (trigger.contains(node) || content.contains(node)),
      close: (reason) => {
        // Escape gives the focus in it back to the trigger.
        const focus_in = content.contains(document.activeElement);
        setOpen(false);
        if (reason === "escape" && focus_in) trigger.focus();
      },
    });
    const listening = new AbortController();
    const { signal } = listening;
    // Only `window` receives `resize`.
    window.addEventListener("resize", resize, { passive: true, signal });
    // Any scroll, a box's inside the page too, moves the trigger.
    document.addEventListener("scroll", resize, {
      capture: true,
      passive: true,
      signal,
    });
    onCleanup(() => {
      overlay.remove();
      listening.abort();
    });
  });

  // What Tab stops on in it, such as its links.
  const focusables = () => [...content.querySelectorAll<HTMLElement>(TAB_STOP)];

  const resize = () => {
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

  return (
    <>
      {/* No tip over its own open popover. */}
      <Tip content={props.label} kind="control" disabled={open()} class="flex">
        <button
          ref={trigger}
          onClick={() => {
            if (open()) {
              setOpen(false);
            } else {
              setOpen(true);
              // In the top layer: over any stacking context of the page.
              layer.showPopover();
              resize();
            }
          }}
          // As the browser's: the focus stays on the button, and Tab goes on
          // into the popover, which is drawn elsewhere.
          onKeyDown={(event) => {
            if (event.key !== "Tab" || event.shiftKey || !open()) return;
            const first = focusables().at(0);
            if (first === undefined) return;
            event.preventDefault();
            first.focus();
          }}
          aria-label={props.label}
          aria-haspopup="dialog"
          aria-expanded={open()}
          aria-controls={open() ? id : undefined}
          class={`${props.triggerClass !== undefined ? props.triggerClass : ""} rounded-full p-1 transition-colors`}
        >
          {props.trigger}
        </button>
      </Tip>

      <Show when={open()}>
        <Portal>
          {/* The window, in the top layer; the page's overlays close it, not
              the browser (`manual`). */}
          <div
            ref={layer}
            popover="manual"
            class="pointer-events-none fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0"
            // Out of its ends, back to the button, then on as if the popover
            // were not there.
            onKeyDown={(event) => {
              // A tip in it took the key, into its own links.
              if (event.key !== "Tab" || event.defaultPrevented) return;
              const all = focusables();
              const end = event.shiftKey ? all.at(0) : all.at(-1);
              if (event.target !== end) return;
              trigger.focus();
              if (event.shiftKey) event.preventDefault();
            }}
          >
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
          </div>
        </Portal>
      </Show>
    </>
  );
}
