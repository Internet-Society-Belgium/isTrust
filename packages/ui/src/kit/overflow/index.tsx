/* global clearTimeout */
import { createSignal, JSX, onCleanup, onMount } from "solid-js";
import { isServer } from "solid-js/web";
import { scroll_at, thumb_of } from "./slider";

// The slider hides this long after the last scroll.
const HIDE_MS = 150;
// An arrow key scrolls by this, and a wheel's line.
const ARROW_PX = 40;
const LINE_PX = 40;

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
  // The pointer (a mouse) or a finger is on the line.
  let hovered = false;
  let touched = false;
  let hide_delay: ReturnType<typeof setTimeout> | undefined;
  // Where the thumb was grabbed, from its left edge.
  let grab = 0;
  // Where the code last scrolled the line: that scroll shows no slider.
  let scrolled_by_code: number | undefined;

  const max = () => element.scrollWidth - element.clientWidth;
  // One pixel of slack: scrolling can stop a fraction short of the end.
  const clipped = () => max() > 1;

  const measure = () => {
    setOverflowBegin(clipped() && element.scrollLeft > 0);
    setOverflowEnd(clipped() && element.scrollLeft < max() - 1);
    setThumb(
      thumb_of(element.clientWidth, element.scrollWidth, element.scrollLeft),
    );
  };

  // Shows the slider, and hides it right after the last scroll, unless the
  // pointer, a finger, a drag or the focus is still on the line.
  const reveal = () => {
    clearTimeout(hide_delay);
    if (!clipped()) {
      setShown(false);
      return;
    }
    setShown(true);
    const held =
      hovered || touched || dragging() || document.activeElement === element;
    if (!held) hide_delay = setTimeout(() => setShown(false), HIDE_MS);
  };

  // A wheel turns vertically: it scrolls the line sideways instead, until the
  // end it turns toward; from there, the page scrolls as usual.
  // A pinch (Ctrl) zooms the page, as everywhere.
  const on_wheel = (event: WheelEvent) => {
    // Read before `deltaMode`: Firefox then gives pixels too.
    const { deltaX, deltaY } = event;
    if (event.ctrlKey || Math.abs(deltaY) <= Math.abs(deltaX)) return;
    const at_end =
      deltaY < 0 ? element.scrollLeft <= 0 : element.scrollLeft >= max() - 1;
    if (!clipped() || at_end) return;
    // In lines or pages, where a browser still counts so.
    const unit =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? LINE_PX
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? element.clientWidth
          : 1;
    element.scrollLeft += deltaY * unit;
    event.preventDefault();
  };

  // Its width and its text can change after it is drawn: a resized window, a
  // late font, a row updated in place (even with a text of the same width).
  // The end of a domain matters most: it shows again.
  const update = () => {
    if (props.direction === "rtl") {
      element.scrollLeft = element.scrollWidth;
      scrolled_by_code = element.scrollLeft;
    }
    measure();
  };
  let resized: ResizeObserver | undefined;
  let changed: MutationObserver | undefined;

  onMount(() => {
    // On the root: the wheel scrolls over the slider too.
    root.addEventListener("wheel", on_wheel, { passive: false });
    resized = new ResizeObserver(update);
    resized.observe(element);
    resized.observe(content);
    changed = new MutationObserver(update);
    changed.observe(content, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  });

  onCleanup(() => {
    // Nothing was set up: `onMount` doesn't run on the server.
    if (isServer) return;
    clearTimeout(hide_delay);
    root.removeEventListener("wheel", on_wheel);
    resized?.disconnect();
    changed?.disconnect();
  });

  // The thumb's left edge goes under the pointer, less where it was grabbed.
  const drag_to = (event: PointerEvent, bar: HTMLElement) => {
    const x = event.clientX - bar.getBoundingClientRect().left;
    element.scrollLeft = scroll_at(
      element.clientWidth,
      element.scrollWidth,
      x - grab,
    );
  };

  const release = () => {
    setDragging(false);
    reveal();
  };

  // A swipe ends in a cancel: the browser takes it over to scroll.
  const untouch = () => {
    touched = false;
    reveal();
  };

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
        tabIndex={overflowBegin() || overflowEnd() ? 0 : undefined}
        class="[scrollbar-width:none] overflow-x-auto overflow-y-hidden overscroll-x-contain text-nowrap [&::-webkit-scrollbar]:hidden"
        onScroll={() => {
          measure();
          if (element.scrollLeft !== scrolled_by_code) reveal();
          scrolled_by_code = undefined;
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
        // The thumb drags; a press on the track puts the thumb's middle under
        // the pointer, then drags it.
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const bar = event.currentTarget;
          const { left, width } = thumb();
          const x = event.clientX - bar.getBoundingClientRect().left;
          grab = x >= left && x <= left + width ? x - left : width / 2;
          bar.setPointerCapture(event.pointerId);
          // No text selection, nor focus taken from the text.
          event.preventDefault();
          setDragging(true);
          drag_to(event, bar);
          reveal();
        }}
        onPointerMove={(event) => {
          if (dragging()) drag_to(event, event.currentTarget);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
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
