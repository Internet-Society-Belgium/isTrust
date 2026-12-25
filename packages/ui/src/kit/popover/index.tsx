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
import { TIP } from "../tip";

export function Popover(props: {
  trigger: JSX.Element;
  triggerClass?: string;
  // Names the trigger and the dialog for screen readers.
  label: string;
  children: JSX.Element;
}) {
  const [open, setOpen] = createSignal<boolean>(false);
  const id = createUniqueId();

  let trigger!: HTMLButtonElement;
  let container!: HTMLDivElement;
  let anchor!: HTMLDivElement;
  let content!: HTMLDivElement;

  // Only while it is open, the page moves it and closes it.
  createEffect(() => {
    if (!open()) return;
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
    document.addEventListener("keydown", closeOnEscape, { signal });
    document.addEventListener("pointerdown", closeOnEvent, {
      passive: true,
      signal,
    });
    // An open popover holds the focus: focus leaving it closes it.
    document.addEventListener("focus", closeOnEvent, {
      capture: true,
      passive: true,
      signal,
    });
    onCleanup(() => {
      listening.abort();
    });
  });

  const resize = () => {
    if (!open()) return;

    const windowVisibleWidth = window.innerWidth;
    const windowVisibleHeight = window.innerHeight;

    const triggerVisibleRect = trigger.getBoundingClientRect();

    const triggerRect = {
      y: triggerVisibleRect.y + window.scrollY,
      x: triggerVisibleRect.x + window.scrollX,
      width: triggerVisibleRect.width,
      height: triggerVisibleRect.height,
    };

    const windowMargin = 20;

    const triggerVisibleHeightProportion =
      triggerVisibleRect.y / windowVisibleHeight;

    const align = triggerVisibleHeightProportion < 0.5 ? "bottom" : "top";

    const arrowMargin = 10;

    const safeX = Math.min(triggerRect.x - arrowMargin, windowMargin);
    const safeY =
      align === "top" ? windowMargin : triggerRect.y + triggerRect.height;
    const safeWidth =
      windowVisibleWidth -
      safeX -
      Math.min(
        windowVisibleWidth - (triggerRect.x + triggerRect.width + arrowMargin),
        windowMargin,
      );
    const safeHeight =
      align === "top"
        ? triggerRect.y - safeY
        : windowVisibleHeight - windowMargin - safeY;

    const anchorWidth = 16;
    // The arrow's height, and a pixel between it and the trigger.
    const anchor_gap = 8 + 1;
    const anchorX = triggerRect.x + triggerRect.width / 2 - anchorWidth / 2;

    anchor.style.transform = `rotate(${align === "top" ? "0" : "180"}deg)`;
    anchor.style.left = `${anchorX.toString()}px`;
    anchor.style.top = `${(align === "top" ? triggerRect.y - anchor_gap : triggerRect.y + triggerRect.height + 1).toString()}px`;

    container.style.left = `${safeX.toString()}px`;
    container.style.top = `${(safeY + (align === "top" ? 0 : anchor_gap)).toString()}px`;
    container.style.width = `${safeWidth.toString()}px`;
    container.style.height = `${(safeHeight - anchor_gap).toString()}px`;
    container.style.alignItems = align === "top" ? "flex-end" : "flex-start";

    // Measured where it would be unshifted: a shift from an earlier call
    // would count twice.
    content.style.transform = "";
    const contentVisibleRect = content.getBoundingClientRect();

    const diffAnchorContentLeft = anchorX - contentVisibleRect.x;
    const diffAnchorContentRight = -(
      contentVisibleRect.x +
      contentVisibleRect.width -
      (anchorX + anchorWidth)
    );

    if (diffAnchorContentLeft < 0) {
      content.style.transform = `translate(${(diffAnchorContentLeft - arrowMargin).toString()}px, 0px)`;
    } else if (diffAnchorContentRight > 0) {
      content.style.transform = `translate(${(diffAnchorContentRight + arrowMargin).toString()}px, 0px)`;
    }

    container.style.opacity = "1";
    anchor.style.opacity = "1";

    content.style.pointerEvents = "auto";
  };

  const closeOnEscape = (event: KeyboardEvent) => {
    // A tip open in it took this Escape (the innermost layer closes first).
    if (!open() || event.defaultPrevented) return;

    // Escape closes it and gives the focus back to the trigger.
    if (event.key === "Escape") {
      setOpen(false);
      trigger.focus();
    }
  };

  const closeOnEvent = (event: Event) => {
    if (!open()) return;

    const target = event.target;

    // A tip in it is drawn outside it (`data-tip`): a press on that tip, such
    // as to select a link's address, stays in the popover.
    const in_tip = target instanceof Element && target.closest(TIP) !== null;
    if (
      !(target instanceof Node) ||
      (!trigger.contains(target) && !content.contains(target) && !in_tip)
    ) {
      setOpen(false);
    }
  };

  return (
    <>
      <button
        ref={trigger}
        onClick={() => {
          if (open()) {
            setOpen(false);
          } else {
            setOpen(true);

            resize();
            // Into the popover, so Tab reaches its links next.
            content.focus({ preventScroll: true });
          }
        }}
        aria-label={props.label}
        aria-haspopup="dialog"
        aria-expanded={open()}
        aria-controls={open() ? id : undefined}
        class={`${props.triggerClass !== undefined ? props.triggerClass : ""} rounded-full p-1 transition-colors`}
      >
        {props.trigger}
      </button>

      <Show when={open()}>
        <Portal>
          <div
            ref={anchor}
            // A drop shadow follows the arrow's shape; a box shadow would
            // draw a rectangle.
            class="absolute drop-shadow-xl transition-opacity"
            style={{ opacity: "0", "z-index": 11 }}
          >
            <svg width="16px" height="8px" viewBox="0 0 255 127.5">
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
            class="pointer-events-none absolute flex justify-center transition"
            style={{ opacity: "0", "z-index": 10 }}
          >
            <div
              ref={content}
              id={id}
              role="dialog"
              aria-label={props.label}
              class="ring-accented max-h-59 w-max max-w-[min(17.5rem,100%)] min-w-30 overflow-y-auto overscroll-contain rounded-xl shadow-xl ring outline-none"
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
        </Portal>
      </Show>
    </>
  );
}
