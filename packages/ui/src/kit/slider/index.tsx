/* global AbortController, clearTimeout */
import { createSignal, onCleanup, onMount } from "solid-js";
import { in_overlay as in_overlay_of } from "../dom/overlay";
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
const REACH = 16;

export type SliderHandle = {
  reveal: () => void;
  // Not the user's scroll: it shows no slider.
  // eslint-disable-next-line no-unused-vars
  scroll_quietly: (to: number) => void;
};

export function Slider(props: {
  axis: "x" | "y";
  scroller: () => HTMLElement;
  area: () => HTMLElement;
  held?: () => boolean;
  rounded?: boolean;
  // eslint-disable-next-line no-unused-vars
  ref?: (handle: SliderHandle) => void;
}) {
  const [thumb, setThumb] = createSignal({ left: 0, width: 0 });
  const [edges, setEdges] = createSignal({ start: 0, end: 0 });
  const [shown, setShown] = createSignal<boolean>(false);
  const [dragging, setDragging] = createSignal<boolean>(false);

  let slider!: HTMLDivElement;
  let hovered = false;
  let touched = false;
  let hide_delay: ReturnType<typeof setTimeout> | undefined;
  let grab = 0;
  let scrolled_by_code: number | undefined;

  // No slider changes its axis.
  // eslint-disable-next-line solid/reactivity
  const x = props.axis === "x";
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

  // eslint-disable-next-line solid/reactivity
  props.ref?.({
    reveal,
    scroll_quietly: (to) => {
      scroll_to(to);
      scrolled_by_code = position();
    },
  });

  const in_overlay = (target: EventTarget | null) =>
    in_overlay_of(target, props.area());

  onMount(() => {
    const scroller = props.scroller();
    const area = props.area();
    const listening = new AbortController();
    const { signal } = listening;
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
        const over = !in_overlay(event.target);
        if (over === hovered) return;
        hovered = over;
        reveal();
      },
      { signal },
    );
    area.addEventListener(
      "pointerleave",
      (event) => {
        if (event.pointerType === "touch") return;
        hovered = false;
        reveal();
      },
      { signal },
    );
    scroller.addEventListener(
      "pointerdown",
      (event) => {
        if (in_overlay(event.target)) return;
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
    // A drag on the slider is no click on what holds the box. On the element:
    // Solid's delegated listener comes too late to stop it.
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
      listening.abort();
      resize_observer.disconnect();
    });
  });

  const drag_to = (event: PointerEvent, bar: HTMLElement) => {
    scroll_to(scroll_at(size(), full(), along(event, bar) - grab));
  };

  const drag = (value: boolean) => {
    setDragging(value);
    props.area().classList.toggle("select-none", value);
    reveal();
  };

  const fade =
    "from-container pointer-events-none absolute to-transparent transition-opacity duration-200 motion-reduce:transition-none";
  return (
    <>
      <div
        classList={{
          "inset-y-0 left-0 w-4 bg-linear-to-r": x,
          "inset-x-0 top-0 h-4 bg-linear-to-b": !x,
          "rounded-t-xl": !x && props.rounded === true,
          "rounded-l-xl": x && props.rounded === true,
        }}
        class={fade}
        style={{ opacity: edges().start }}
      />
      <div
        classList={{
          "inset-y-0 right-0 w-4 bg-linear-to-l": x,
          "inset-x-0 bottom-0 h-4 bg-linear-to-t": !x,
          "rounded-b-xl": !x && props.rounded === true,
          "rounded-r-xl": x && props.rounded === true,
        }}
        class={fade}
        style={{ opacity: edges().end }}
      />
      {/* A named group: the thumb darkens while it is dragged, even when the
          pointer has left the strip. */}
      <div
        ref={slider}
        aria-hidden="true"
        data-testid="slider"
        data-dragging={dragging() ? "" : undefined}
        classList={{
          "opacity-100": shown(),
          "pointer-events-none opacity-0": !shown(),
          // In the leading under the line's descenders: a click on the text never
          // lands on it.
          "inset-x-0 -bottom-0.5 h-1": x,
          "inset-y-3 right-0.5 w-1": !x,
        }}
        // shortcut: a touch-first device (`pointer: coarse`) lets every input
        // through, so an iPad's pen or mouse cannot drag the thumb; upgrade if
        // users ask.
        class="group/slider absolute z-1 touch-none transition-opacity forced-colors:forced-color-adjust-none pointer-coarse:pointer-events-none"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const bar = event.currentTarget;
          const { left, width } = thumb();
          const at = along(event, bar);
          event.preventDefault();
          const on_thumb = at >= left && at <= left + width;
          if (!on_thumb && !event.altKey && !event.shiftKey) {
            // shortcut: one page a press; a held press doesn't repeat it.
            scroll_by(at < left ? -size() : size());
            reveal();
            return;
          }
          grab = on_thumb ? at - left : width / 2;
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
        onWheel={(event) => {
          const delta = x
            ? wheel_dx(event.deltaX, event.deltaY, event.shiftKey)
            : wheel_dy(event.deltaX, event.deltaY);
          const by = delta * wheel_unit(event.deltaMode, size());
          if (by === 0) return;
          event.preventDefault();
          scroll_to(position() + by);
        }}
      >
        {/* The track, and the thumb, 2px thick: under a line, in its leading,
          under the descenders, so it covers no text. */}
        <div
          classList={{
            "inset-x-0 bottom-0.5 h-0.5": x,
            "inset-y-0 right-0 w-0.5": !x,
          }}
          class="bg-border absolute rounded-full forced-colors:bg-[GrayText]"
        />
        <div
          data-testid="thumb"
          classList={{ "bottom-0.5 h-0.5": x, "right-0 w-0.5": !x }}
          class="bg-dimmed group-data-dragging/slider:bg-muted/70 absolute rounded-full transition-colors forced-colors:bg-[CanvasText]"
          style={
            x
              ? {
                  left: `${thumb().left.toString()}px`,
                  width: `${thumb().width.toString()}px`,
                }
              : {
                  top: `${thumb().left.toString()}px`,
                  height: `${thumb().width.toString()}px`,
                }
          }
        />
      </div>
    </>
  );
}
