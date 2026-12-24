/* global clearTimeout */
import { createSignal, JSX, onCleanup, onMount } from "solid-js";
import { isServer } from "solid-js/web";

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
  let hideDelay: ReturnType<typeof setTimeout> | undefined;
  let pageDelay: ReturnType<typeof setTimeout> | undefined;

  const max = () => element.scrollWidth - element.clientWidth;
  // One pixel of slack: scrolling can stop a fraction short of the end.
  const clipped = () => max() > 1;

  const computeOverflow = () => {
    const width = element.clientWidth;
    const thumbWidth = Math.max(24, (width * width) / element.scrollWidth);
    setOverflowBegin(clipped() && element.scrollLeft > 0);
    setOverflowEnd(clipped() && element.scrollLeft < max() - 1);
    setThumb({
      width: thumbWidth,
      left: clipped() ? (element.scrollLeft / max()) * (width - thumbWidth) : 0,
    });
  };

  // Shows the slider, and hides it right after the last scroll, unless the
  // pointer, a finger or the focus is still on the line.
  const reveal = () => {
    if (!clipped()) return;
    setShown(true);
    clearTimeout(hideDelay);
    if (
      !hovered &&
      !touched &&
      !dragging() &&
      document.activeElement !== element
    ) {
      hideDelay = setTimeout(() => setShown(false), 150);
    }
  };

  // A wheel turns vertically: it scrolls the line sideways instead.
  const onWheel = (event: WheelEvent) => {
    if (!clipped() || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    element.scrollLeft += event.deltaY;
    event.preventDefault();
  };

  // The end of a domain matters most: show it, again when the text changes.
  const toStart = () => {
    if (props.direction === "rtl") element.scrollLeft = element.scrollWidth;
  };

  // Its width and its text can change after it is drawn: a resized window, a
  // late font, a row updated in place.
  let observer: ResizeObserver | undefined;
  let contentObserver: ResizeObserver | undefined;

  onMount(() => {
    // On the root: the wheel scrolls over the slider too.
    root.addEventListener("wheel", onWheel, { passive: false });
    observer = new ResizeObserver(computeOverflow);
    observer.observe(element);
    contentObserver = new ResizeObserver(() => {
      toStart();
      computeOverflow();
    });
    contentObserver.observe(content);
  });

  onCleanup(() => {
    // Nothing was set up: `onMount` doesn't run on the server.
    if (isServer) return;
    clearTimeout(hideDelay);
    clearTimeout(pageDelay);
    root.removeEventListener("wheel", onWheel);
    observer?.disconnect();
    contentObserver?.disconnect();
  });

  let dragStartX = 0;
  let dragStartScroll = 0;
  // Where the pointer holds the track, from the slider's left edge.
  let pageX = 0;

  // A page toward the pointer held on the track, then again while it is held,
  // until the thumb reaches it: as a browser's scrollbar does, by 87.5% of
  // the width.
  const page = (delay: number) => {
    const { left, width } = thumb();
    if (pageX >= left && pageX <= left + width) return;
    element.scrollLeft += (pageX < left ? -1 : 1) * element.clientWidth * 0.875;
    pageDelay = setTimeout(() => {
      page(60);
    }, delay);
  };

  const release = () => {
    clearTimeout(pageDelay);
    setDragging(false);
    reveal();
  };

  const overflowing = () => overflowBegin() || overflowEnd();

  return (
    // A named group: the slider darkens while the pointer is anywhere on the
    // line, not only on its own strip, so moving over the text never flips it.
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
          computeOverflow();
          reveal();
        }}
        onPointerDown={(event) => {
          touched = event.pointerType !== "mouse";
          reveal();
        }}
        // A swipe ends in a cancel: the browser takes it over to scroll.
        onPointerUp={() => {
          touched = false;
          reveal();
        }}
        onPointerCancel={() => {
          touched = false;
          reveal();
        }}
        onFocus={reveal}
        onBlur={reveal}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          element.scrollBy({ left: event.key === "ArrowRight" ? 40 : -40 });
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
        class="absolute inset-x-0 bottom-0 h-2 touch-none transition-opacity"
        // As a scrollbar: the thumb drags, the track pages toward the pointer,
        // and a Shift-click moves the thumb under the pointer, then drags.
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const { left, width } = thumb();
          const x = event.clientX - rect.left;
          event.currentTarget.setPointerCapture(event.pointerId);
          // No text selection, nor focus taken from the text.
          event.preventDefault();
          reveal();
          if (event.shiftKey) {
            element.scrollLeft =
              ((x - width / 2) / (rect.width - width)) * max();
          } else if (x < left || x > left + width) {
            pageX = x;
            page(300);
            return;
          }
          dragStartX = event.clientX;
          dragStartScroll = element.scrollLeft;
          setDragging(true);
        }}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          pageX = event.clientX - rect.left;
          if (!dragging()) return;
          element.scrollLeft =
            dragStartScroll +
            ((event.clientX - dragStartX) * max()) /
              (rect.width - thumb().width);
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
