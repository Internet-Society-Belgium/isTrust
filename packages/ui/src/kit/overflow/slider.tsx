/* global AbortController */
import { Accessor, onCleanup, onMount } from "solid-js";
import { scroll_at, wheel_dx, wheel_unit } from "./thumb";

// A clipped line's slider: over the bottom of the line, so nothing moves when
// it shows. The text itself is what screen readers and the keyboard use.
export function Slider(props: {
  scroller: () => HTMLDivElement;
  thumb: Accessor<{ left: number; width: number }>;
  shown: Accessor<boolean>;
  // The thumb is dragged, or let go.
  // eslint-disable-next-line no-unused-vars
  onDrag(dragging: boolean): void;
  // It scrolled the line, or a drag began.
  reveal(): void;
}) {
  let slider!: HTMLDivElement;
  let dragging = false;
  // Where the thumb was grabbed, from its left edge.
  let grab = 0;

  onMount(() => {
    // A drag or a press on the slider ends in a click: it is no press on what
    // the line sits in (a tip's word). On the element: Solid's listener on the
    // page comes too late to stop it.
    const listening = new AbortController();
    slider.addEventListener(
      "click",
      (event) => {
        event.stopPropagation();
      },
      { signal: listening.signal },
    );
    onCleanup(() => {
      listening.abort();
    });
  });

  // The thumb's left edge goes under the pointer, less where it was grabbed.
  const drag_to = (event: PointerEvent, bar: HTMLElement) => {
    const scroller = props.scroller();
    const x = event.clientX - bar.getBoundingClientRect().left;
    scroller.scrollLeft = scroll_at(
      scroller.clientWidth,
      scroller.scrollWidth,
      x - grab,
    );
  };

  return (
    <div
      ref={slider}
      aria-hidden="true"
      data-testid="slider"
      classList={{
        "opacity-100": props.shown(),
        "pointer-events-none opacity-0": !props.shown(),
      }}
      // Only in leading, where no letter reaches: the 2px under this line's
      // descenders (Inter, measured), and as much of the next line's leading
      // above its letters, over that line (`z-1`). A click on the text never
      // lands on it.
      // On a touch screen, a finger goes through to the line and swipes it,
      // as with a phone's scroll indicators.
      // shortcut: a touch-first device (`pointer: coarse`) lets every input
      // through, so an iPad's pen or mouse cannot drag the thumb; upgrade if
      // users ask.
      // High contrast drops backgrounds: the track and the thumb take system
      // colors, as a scrollbar does.
      class="absolute inset-x-0 -bottom-0.5 z-1 h-1 touch-none transition-opacity forced-colors:forced-color-adjust-none pointer-coarse:pointer-events-none"
      // The thumb drags. A press on the track scrolls a page toward the
      // pointer, as a scrollbar does; with Alt or Shift, it puts the thumb's
      // middle under the pointer, then drags it.
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        const scroller = props.scroller();
        const bar = event.currentTarget;
        const { left, width } = props.thumb();
        const x = event.clientX - bar.getBoundingClientRect().left;
        // No text selection, nor focus taken from the text.
        event.preventDefault();
        const on_thumb = x >= left && x <= left + width;
        if (!on_thumb && !event.altKey && !event.shiftKey) {
          // shortcut: one page a press; a held press doesn't repeat it.
          scroller.scrollBy({
            left: x < left ? -scroller.clientWidth : scroller.clientWidth,
          });
          props.reveal();
          return;
        }
        grab = on_thumb ? x - left : width / 2;
        bar.setPointerCapture(event.pointerId);
        dragging = true;
        props.onDrag(true);
        drag_to(event, bar);
        props.reveal();
      }}
      onPointerMove={(event) => {
        if (dragging) drag_to(event, event.currentTarget);
      }}
      // The drag holds the pointer: it ends when the pointer goes, on an up
      // or a cancel.
      onLostPointerCapture={() => {
        dragging = false;
        props.onDrag(false);
      }}
      // The strip is beside the line, not in it: it passes the wheel on.
      onWheel={(event) => {
        const scroller = props.scroller();
        const dx =
          wheel_dx(event.deltaX, event.deltaY, event.shiftKey) *
          wheel_unit(event.deltaMode, scroller.clientWidth);
        if (dx === 0) return;
        event.preventDefault();
        scroller.scrollLeft += dx;
      }}
    >
      {/* In the line's leading, under the descenders: it covers no text. */}
      <div class="bg-border absolute inset-x-0 bottom-0.5 h-0.5 rounded-full forced-colors:bg-[GrayText]" />
      <div
        data-testid="thumb"
        class="bg-dimmed group-data-dragging/slider:bg-muted/70 absolute bottom-0.5 h-0.5 rounded-full transition-colors forced-colors:bg-[CanvasText]"
        style={{
          left: `${props.thumb().left.toString()}px`,
          width: `${props.thumb().width.toString()}px`,
        }}
      />
    </div>
  );
}
