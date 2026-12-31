/* global AbortController, clearTimeout */
import { in_overlay } from "@/kit/dom/overlay";
import { createSignal, onCleanup, onMount, untrack } from "solid-js";
import {
  fade_of,
  scroll_at,
  scrolls,
  thumb_of,
  wheel_dx,
  wheel_dy,
  wheel_unit,
} from "./thumb";

const HIDE_MS = 1000;
const SHRINK_MS = 300;
const REACH = 16;
// The pointer this close to the edge widens the bar: it needn't land on it.
const ZONE_PX = 20;

export type SliderHandle = {
  reveal: () => void;
  // Not the user's scroll: it shows no slider.
  scroll_quietly: (to: number) => void;
};

export function Slider(props: {
  axis: "x" | "y";
  scroller: () => HTMLElement;
  area: () => HTMLElement;
  held?: () => boolean;
  ref?: (handle: SliderHandle) => void;
}) {
  const [thumb, setThumb] = createSignal({ start: 0, length: 0 });
  const [edges, setEdges] = createSignal({ start: 0, end: 0 });
  const [shown, setShown] = createSignal<boolean>(false);
  const [dragging, setDragging] = createSignal<boolean>(false);
  const [wide, setWide] = createSignal<boolean>(false);

  let slider!: HTMLDivElement;
  let hovered = false;
  let touched = false;
  let near = false;
  let hide_delay: ReturnType<typeof setTimeout> | undefined;
  let shrink_delay: ReturnType<typeof setTimeout> | undefined;
  let grab = 0;
  let scrolled_by_code: number | undefined;

  // No slider changes its axis.
  const x = untrack(() => props.axis === "x");
  const size = () =>
    x ? props.scroller().clientWidth : props.scroller().clientHeight;
  const full = () =>
    x ? props.scroller().scrollWidth : props.scroller().scrollHeight;
  const position = () =>
    x ? props.scroller().scrollLeft : props.scroller().scrollTop;
  const scroll_to = (to: number) => {
    if (x) props.scroller().scrollLeft = to;
    else props.scroller().scrollTop = to;
  };
  const scroll_by = (by: number) => {
    props.scroller().scrollBy(x ? { left: by } : { top: by });
  };
  const along = (event: PointerEvent, bar: HTMLElement) => {
    const rect = bar.getBoundingClientRect();
    return x ? event.clientX - rect.left : event.clientY - rect.top;
  };
  const clipped = () => scrolls(full() - size());

  const measure = () => {
    setThumb(thumb_of(size(), full(), position()));
    setEdges(fade_of(position(), full() - size(), REACH));
  };

  const reveal = () => {
    clearTimeout(hide_delay);
    if (!clipped()) {
      setShown(false);
      return;
    }
    setShown(true);
    const held = hovered || touched || dragging() || props.held?.() === true;
    if (!held) hide_delay = setTimeout(() => setShown(false), HIDE_MS);
  };

  const widen = () => {
    clearTimeout(shrink_delay);
    if (near || dragging()) setWide(true);
    else shrink_delay = setTimeout(() => setWide(false), SHRINK_MS);
  };

  // eslint-disable-next-line solid/reactivity -- called once, at setup
  props.ref?.({
    reveal,
    scroll_quietly: (to) => {
      scroll_to(to);
      scrolled_by_code = position();
    },
  });

  onMount(() => {
    const scroller = props.scroller();
    const area = props.area();
    const listeners = new AbortController();
    const { signal } = listeners;
    scroller.addEventListener(
      "scroll",
      () => {
        measure();
        if (position() !== scrolled_by_code) reveal();
        scrolled_by_code = undefined;
      },
      { passive: true, signal },
    );
    area.addEventListener(
      "pointerover",
      (event) => {
        if (event.pointerType === "touch") return;
        const over = !in_overlay(event.target, area);
        if (over === hovered) return;
        hovered = over;
        reveal();
      },
      { signal },
    );
    area.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        const rect = area.getBoundingClientRect();
        const to_edge = x
          ? rect.bottom - event.clientY
          : rect.right - event.clientX;
        const close =
          to_edge <= ZONE_PX && clipped() && !in_overlay(event.target, area);
        if (close === near) return;
        near = close;
        widen();
      },
      { signal },
    );
    area.addEventListener(
      "pointerleave",
      (event) => {
        if (event.pointerType === "touch") return;
        hovered = false;
        near = false;
        widen();
        reveal();
      },
      { signal },
    );
    // Over the whole line, not only the bar: a vertical wheel scrolls it too.
    if (x)
      area.addEventListener(
        "wheel",
        (event) => {
          if (event.ctrlKey || !clipped() || in_overlay(event.target, area))
            return;
          const by =
            wheel_dx(event.deltaX, event.deltaY) *
            wheel_unit(event.deltaMode, size());
          if (by === 0) return;
          event.preventDefault();
          scroll_to(position() + by);
        },
        { passive: false, signal },
      );
    scroller.addEventListener(
      "pointerdown",
      (event) => {
        if (in_overlay(event.target, area)) return;
        touched = event.pointerType === "touch";
        reveal();
      },
      { signal },
    );
    const untouch = () => {
      touched = false;
      reveal();
    };
    scroller.addEventListener("pointerup", untouch, { signal });
    scroller.addEventListener("pointercancel", untouch, { signal });
    // On the element: Solid's delegated listener is too late to stop the click.
    slider.addEventListener(
      "click",
      (event) => {
        event.stopPropagation();
      },
      { signal },
    );
    const resize_observer = new ResizeObserver(measure);
    resize_observer.observe(scroller);
    if (scroller.firstElementChild)
      resize_observer.observe(scroller.firstElementChild);
    onCleanup(() => {
      clearTimeout(hide_delay);
      clearTimeout(shrink_delay);
      listeners.abort();
      resize_observer.disconnect();
    });
  });

  const drag_to = (event: PointerEvent, bar: HTMLElement) => {
    scroll_to(scroll_at(size(), full(), along(event, bar) - grab));
  };

  const drag = (value: boolean) => {
    setDragging(value);
    props.area().classList.toggle("select-none", value);
    widen();
    reveal();
  };

  const Fade = (fade: { class: string; opacity: number }) => (
    <div
      class={`pointer-events-none absolute from-container to-transparent transition-opacity duration-200 ${fade.class}`}
      style={{ opacity: fade.opacity }}
    />
  );
  return (
    <>
      <Fade
        class={
          x
            ? "inset-y-0 left-0 w-4 bg-linear-to-r"
            : "inset-x-0 top-0 h-4 rounded-t-xl bg-linear-to-b"
        }
        opacity={edges().start}
      />
      <Fade
        class={
          x
            ? "inset-y-0 right-0 w-4 bg-linear-to-l"
            : "inset-x-0 bottom-0 h-4 rounded-b-xl bg-linear-to-t"
        }
        opacity={edges().end}
      />
      {/* A named group: the thumb stays dark while dragged off the strip. */}
      <div
        ref={slider}
        aria-hidden="true"
        data-testid="slider"
        data-dragging={dragging() ? "" : undefined}
        data-wide={wide() ? "" : undefined}
        classList={{
          "opacity-100": shown(),
          "pointer-events-none opacity-0": !shown(),
          // Under the descenders: a click on the text never lands on it, until it widens.
          "inset-x-0 -bottom-0.5 h-1 data-wide:h-2.5": x,
          "inset-y-3 right-0.5 w-1 data-wide:w-2.5": !x,
        }}
        // shortcut: on `pointer: coarse` an iPad's pen or mouse can't drag it, upgrade if users ask.
        class="group/slider absolute z-1 touch-none transition-opacity forced-colors:forced-color-adjust-none pointer-coarse:pointer-events-none"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const bar = event.currentTarget;
          const { start, length } = thumb();
          const at = along(event, bar);
          event.preventDefault();
          const on_thumb = at >= start && at <= start + length;
          if (!on_thumb && !event.altKey && !event.shiftKey) {
            // shortcut: one page a press; a held press doesn't repeat it.
            scroll_by(at < start ? -size() : size());
            reveal();
            return;
          }
          grab = on_thumb ? at - start : length / 2;
          bar.setPointerCapture(event.pointerId);
          drag(true);
          drag_to(event, bar);
        }}
        onPointerMove={(event) => {
          if (dragging()) drag_to(event, event.currentTarget);
        }}
        onLostPointerCapture={() => {
          drag(false);
        }}
        // The line's own listener takes the wheel on a sideways bar.
        onWheel={(event) => {
          if (x) return;
          const by =
            wheel_dy(event.deltaX, event.deltaY) *
            wheel_unit(event.deltaMode, size());
          if (by === 0) return;
          event.preventDefault();
          scroll_to(position() + by);
        }}
      >
        {/* 2px, in the line's leading under the descenders: it covers no text until it widens. */}
        <div
          classList={{
            "inset-x-0 bottom-0.5 h-0.5 group-data-wide/slider:h-1 transition-[height]":
              x,
            "inset-y-0 right-0 w-0.5 group-data-wide/slider:w-1 transition-[width]":
              !x,
          }}
          class="absolute rounded-full bg-border forced-colors:bg-[GrayText]"
        />
        <div
          data-testid="thumb"
          classList={{
            "bottom-0.5 h-0.5 group-data-wide/slider:h-1 transition-[height,background-color]":
              x,
            "right-0 w-0.5 group-data-wide/slider:w-1 transition-[width,background-color]":
              !x,
          }}
          class="absolute rounded-full bg-dimmed group-data-dragging/slider:bg-muted/70 forced-colors:bg-[CanvasText]"
          style={
            x
              ? {
                  left: `${thumb().start.toString()}px`,
                  width: `${thumb().length.toString()}px`,
                }
              : {
                  top: `${thumb().start.toString()}px`,
                  height: `${thumb().length.toString()}px`,
                }
          }
        />
      </div>
    </>
  );
}
