import {
  createSignal,
  createUniqueId,
  JSX,
  onCleanup,
  onMount,
  Show,
} from "solid-js";
import { isServer, Portal } from "solid-js/web";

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

  onMount(() => {
    // Only `window` receives `resize`.
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("scroll", resize, { passive: true });

    document.addEventListener("keydown", closeOnEscape, { passive: true });
    document.addEventListener("pointerdown", closeOnEvent, {
      passive: true,
    });
    // An open popover holds the focus: focus leaving it closes it.
    document.addEventListener("focus", closeOnEvent, {
      capture: true,
      passive: true,
    });
  });

  onCleanup(() => {
    // Nothing was set up: `onMount` doesn't run on the server.
    if (isServer) return;
    window.removeEventListener("resize", resize);
    document.removeEventListener("scroll", resize);

    document.removeEventListener("keydown", closeOnEscape);
    document.removeEventListener("pointerdown", closeOnEvent);
    document.removeEventListener("focus", closeOnEvent, { capture: true });
  });

  const resize = () => {
    if (isServer || !open()) return;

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
    const anchorX = triggerRect.x + triggerRect.width / 2 - anchorWidth / 2;

    anchor.style.transform = `rotate(${align === "top" ? "0" : "180"}deg)`;
    anchor.style.left = `${anchorX.toString()}px`;
    anchor.style.top = `${(align === "top" ? triggerRect.y - 8 - 1 : triggerRect.y + triggerRect.height + 1).toString()}px`;

    container.style.left = `${safeX.toString()}px`;
    container.style.top = `${(safeY + (align === "top" ? 0 : 8 + 1)).toString()}px`;
    container.style.width = `${safeWidth.toString()}px`;
    container.style.height = `${(safeHeight - (8 + 1)).toString()}px`;
    container.style.alignItems = align === "top" ? "flex-end" : "flex-start";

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
    if (!open()) return;

    // Escape closes it and gives the focus back to the trigger.
    if (event.key === "Escape") {
      setOpen(false);
      trigger.focus();
    }
  };

  const closeOnEvent = (event: Event) => {
    if (!open()) return;

    const target = event.target as Node | null;

    if (
      target === null ||
      (!trigger.contains(target) && !content.contains(target))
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
            class="absolute shadow-lg transition-opacity"
            style={{ opacity: "0", "z-index": 11 }}
          >
            <svg width="16px" height="8px" viewBox="0 0 255 127.5">
              <path
                // A curve at the point: a rounded tip.
                d="M 0,0 L 97.5,97.5 Q 127.5,127.5 157.5,97.5 L 255,0"
                fill="#fff" // var(--color-popover)
                stroke="#cbd5e1" // var(--color-accented)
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
              class="ring-accented max-h-59 w-max max-w-[min(17.5rem,100%)] min-w-30 overflow-y-auto overscroll-contain rounded-xl shadow-[0_16px_40px_-12px_rgb(15_23_42/0.28)] ring outline-none"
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
