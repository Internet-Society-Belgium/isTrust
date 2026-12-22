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

  let element!: HTMLDivElement;
  let content!: HTMLDivElement;
  let hovered = false;
  let hideDelay: ReturnType<typeof setTimeout> | undefined;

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

  // Shows the slider, and hides it a moment after the last touch, unless the
  // pointer or the focus is still on it.
  const reveal = () => {
    if (!clipped()) return;
    setShown(true);
    clearTimeout(hideDelay);
    if (!hovered && !dragging() && document.activeElement !== element) {
      hideDelay = setTimeout(() => setShown(false), 1500);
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
    element.addEventListener("wheel", onWheel, { passive: false });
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
    element.removeEventListener("wheel", onWheel);
    observer?.disconnect();
    contentObserver?.disconnect();
  });

  let dragStartX = 0;
  let dragStartScroll = 0;

  return (
    <div
      class="relative min-w-0"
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
          computeOverflow();
          reveal();
        }}
        onPointerDown={reveal}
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

      {/* The slider: on the line's bottom edge, inside its own box, so nothing
          moves when it shows and it never covers the next row. The text itself
          is what screen readers and the keyboard use. */}
      <div
        aria-hidden="true"
        data-dragging={dragging() ? "" : undefined}
        classList={{
          "opacity-100": shown(),
          "pointer-events-none opacity-0": !shown(),
        }}
        class="group absolute inset-x-0 bottom-0 h-2.5 cursor-pointer touch-none transition-opacity"
        onPointerDown={(event) => {
          const bar = event.currentTarget;
          const rect = bar.getBoundingClientRect();
          const { left, width } = thumb();
          const x = event.clientX - rect.left;
          // On the track, not the thumb: the thumb jumps under the pointer.
          if (x < left || x > left + width) {
            element.scrollLeft =
              ((x - width / 2) / (rect.width - width)) * max();
          }
          dragStartX = event.clientX;
          dragStartScroll = element.scrollLeft;
          bar.setPointerCapture(event.pointerId);
          setDragging(true);
          reveal();
          event.preventDefault();
        }}
        onPointerMove={(event) => {
          if (!dragging()) return;
          const rect = event.currentTarget.getBoundingClientRect();
          element.scrollLeft =
            dragStartScroll +
            ((event.clientX - dragStartX) * max()) /
              (rect.width - thumb().width);
        }}
        onPointerUp={() => {
          setDragging(false);
          reveal();
        }}
        onPointerCancel={() => {
          setDragging(false);
          reveal();
        }}
      >
        {/* Thin until grabbed or pointed at, then thicker upward. */}
        <div class="bg-border absolute inset-x-0 top-2 h-0.5 rounded-full transition-all group-hover:top-1.5 group-hover:h-1 group-data-dragging:top-1.5 group-data-dragging:h-1" />
        <div
          class="bg-dimmed group-hover:bg-primary group-data-dragging:bg-primary absolute top-2 h-0.5 rounded-full transition-all group-hover:top-1.5 group-hover:h-1 group-data-dragging:top-1.5 group-data-dragging:h-1"
          style={{
            left: `${thumb().left.toString()}px`,
            width: `${thumb().width.toString()}px`,
          }}
        />
      </div>
    </div>
  );
}
