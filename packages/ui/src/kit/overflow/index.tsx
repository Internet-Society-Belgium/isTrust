/* global clearTimeout */
import { createSignal, JSX, onCleanup, onMount } from "solid-js";
import { isServer } from "solid-js/web";
import {
  page_toward,
  scroll_by_drag,
  scroll_to_point,
  thumb_of,
} from "./slider";

// The slider hides this long after the last scroll.
const HIDE_MS = 150;
// A track held down pages once, then again every `PAGE_REPEAT_MS` after this.
const PAGE_FIRST_MS = 300;
const PAGE_REPEAT_MS = 60;
// An arrow key scrolls by this.
const ARROW_PX = 40;

// Clips a line of text at either end and fades the clipped side. Clipped text
// scrolls the same way everywhere: a swipe, the wheel, the arrow keys, or a
// slider that shows under it on hover, tap or focus.
export function Overflow(props: { direction?: "rtl"; children: JSX.Element }) {
  const [overflowBegin, setOverflowBegin] = createSignal<boolean>(false);
  const [overflowEnd, setOverflowEnd] = createSignal<boolean>(false);
  const [thumb, setThumb] = createSignal({ left: 0, width: 0 });
  const [shown, setShown] = createSignal<boolean>(false);
  const [dragging, setDragging] = createSignal<boolean>(false);

  let root!: HTMLDivElement;
  let element!: HTMLDivElement;
  let content!: HTMLDivElement;
  let hovered = false;
  let touched = false;
  let hide_delay: ReturnType<typeof setTimeout> | undefined;
  let page_delay: ReturnType<typeof setTimeout> | undefined;

  const max = () => element.scrollWidth - element.clientWidth;
  // One pixel of slack: scrolling can stop a fraction short of the end.
  const clipped = () => max() > 1;

  const compute_overflow = () => {
    setOverflowBegin(clipped() && element.scrollLeft > 0);
    setOverflowEnd(clipped() && element.scrollLeft < max() - 1);
    setThumb(
      thumb_of(element.clientWidth, element.scrollWidth, element.scrollLeft),
    );
  };

  // Shows the slider, and hides it right after the last scroll, unless the
  // pointer, a finger or the focus is still on the line.
  const reveal = () => {
    if (!clipped()) return;
    setShown(true);
    clearTimeout(hide_delay);
    if (
      !hovered &&
      !touched &&
      !dragging() &&
      document.activeElement !== element
    ) {
      hide_delay = setTimeout(() => setShown(false), HIDE_MS);
    }
  };

  // A wheel turns vertically: it scrolls the line sideways instead. At the
  // end it scrolls toward, the page scrolls as usual.
  const on_wheel = (event: WheelEvent) => {
    if (!clipped() || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const at_end =
      event.deltaY < 0
        ? element.scrollLeft <= 0
        : element.scrollLeft >= max() - 1;
    if (at_end) return;
    element.scrollLeft += event.deltaY;
    event.preventDefault();
  };

  // The end of a domain matters most: show it, again when the text changes.
  const show_end = () => {
    if (props.direction === "rtl") element.scrollLeft = element.scrollWidth;
  };

  // Its width and its text can change after it is drawn: a resized window, a
  // late font, a row updated in place. A new text of the same width resizes
  // nothing, so the text is watched too.
  let observer: ResizeObserver | undefined;
  let content_observer: ResizeObserver | undefined;
  let text_observer: MutationObserver | undefined;

  onMount(() => {
    // On the root: the wheel scrolls over the slider too.
    root.addEventListener("wheel", on_wheel, { passive: false });
    observer = new ResizeObserver(compute_overflow);
    observer.observe(element);
    const update = () => {
      show_end();
      compute_overflow();
    };
    content_observer = new ResizeObserver(update);
    content_observer.observe(content);
    text_observer = new MutationObserver(update);
    text_observer.observe(content, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  });

  onCleanup(() => {
    // Nothing was set up: `onMount` doesn't run on the server.
    if (isServer) return;
    clearTimeout(hide_delay);
    clearTimeout(page_delay);
    root.removeEventListener("wheel", on_wheel);
    observer?.disconnect();
    content_observer?.disconnect();
    text_observer?.disconnect();
  });

  let drag_start_x = 0;
  let drag_start_scroll = 0;
  // Where the pointer holds the track, from the slider's left edge.
  let page_x = 0;

  // A page toward the pointer held on the track, then again while it is held,
  // until the thumb reaches it, as a browser's scrollbar does.
  const page = (delay: number) => {
    const step = page_toward(element.clientWidth, page_x, thumb());
    if (step === 0) return;
    element.scrollLeft += step;
    page_delay = setTimeout(() => {
      page(PAGE_REPEAT_MS);
    }, delay);
  };

  const release = () => {
    clearTimeout(page_delay);
    setDragging(false);
    reveal();
  };

  // A swipe ends in a cancel: the browser takes it over to scroll.
  const untouch = () => {
    touched = false;
    reveal();
  };

  const overflowing = () => overflowBegin() || overflowEnd();

  return (
    // A named group: the slider darkens while it is dragged, even when the
    // pointer has left its strip.
    <div
      ref={root}
      data-dragging={dragging() ? "" : undefined}
      classList={{ "select-none": dragging() }}
      class="group/slider relative min-w-0"
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        hovered = true;
        reveal();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        hovered = false;
        reveal();
      }}
    >
      <div
        classList={{
          "from-container bg-linear-to-r to-transparent": overflowBegin(),
        }}
        class="pointer-events-none absolute inset-y-0 left-0 h-full w-4 transition-colors"
      />

      {/* A `div`, not a `p`: it can hold the header's `h1`. */}
      <div
        ref={element}
        tabIndex={overflowing() ? 0 : undefined}
        class="[scrollbar-width:none] overflow-x-auto overflow-y-hidden overscroll-x-contain text-nowrap [&::-webkit-scrollbar]:hidden"
        onScroll={() => {
          compute_overflow();
          reveal();
        }}
        onPointerDown={(event) => {
          touched = event.pointerType !== "mouse";
          reveal();
        }}
        onPointerUp={untouch}
        onPointerCancel={untouch}
        onFocus={reveal}
        onBlur={reveal}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          element.scrollBy({
            left: event.key === "ArrowRight" ? ARROW_PX : -ARROW_PX,
          });
          event.preventDefault();
        }}
      >
        <div ref={content} class="w-max">
          {props.children}
        </div>
      </div>

      <div
        classList={{
          "from-container bg-linear-to-l to-transparent": overflowEnd(),
        }}
        class="pointer-events-none absolute inset-y-0 right-0 h-full w-4 transition-colors"
      />

      {/* The slider: over the bottom of the line, inside its own box, so
          nothing moves when it shows and it never covers the next row. The
          text itself is what screen readers and the keyboard use. */}
      <div
        aria-hidden="true"
        data-testid="slider"
        classList={{
          "opacity-100": shown(),
          "pointer-events-none opacity-0": !shown(),
        }}
        // As tall as the line's leading under the descenders: a click on the
        // text never lands on it.
        class="absolute inset-x-0 bottom-0 h-1 touch-none transition-opacity"
        // As a scrollbar: the thumb drags, the track pages toward the pointer,
        // and a Shift-click moves the thumb under the pointer, then drags.
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const { left, width } = thumb();
          const x = event.clientX - rect.left;
          const line = element.clientWidth;
          event.currentTarget.setPointerCapture(event.pointerId);
          // No text selection, nor focus taken from the text.
          event.preventDefault();
          reveal();
          if (event.shiftKey) {
            element.scrollLeft = scroll_to_point(
              line,
              element.scrollWidth,
              x,
              width,
            );
          } else if (x < left || x > left + width) {
            page_x = x;
            page(PAGE_FIRST_MS);
            return;
          }
          drag_start_x = event.clientX;
          drag_start_scroll = element.scrollLeft;
          setDragging(true);
        }}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          page_x = event.clientX - rect.left;
          if (!dragging()) return;
          element.scrollLeft = scroll_by_drag(
            element.clientWidth,
            element.scrollWidth,
            drag_start_scroll,
            event.clientX - drag_start_x,
            thumb().width,
          );
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {/* In the line's leading, under the descenders: it covers no text. */}
        <div class="bg-border absolute inset-x-0 bottom-0 h-0.5 rounded-full" />
        <div
          class="bg-dimmed group-data-dragging/slider:bg-muted/70 absolute bottom-0 h-0.5 rounded-full transition-colors"
          style={{
            left: `${thumb().left.toString()}px`,
            width: `${thumb().width.toString()}px`,
          }}
        />
      </div>
    </div>
  );
}
