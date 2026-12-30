/* global AbortController */
import { TAB_STOP } from "@/kit/dom/focus";
import { Slider, type SliderHandle } from "@/kit/slider";
import { LINE_PX, scrolls } from "@/kit/slider/thumb";
import { createSignal, JSX, onCleanup, onMount } from "solid-js";

// shortcut: assumes left-to-right (`scrollLeft` from 0 up), handle it once an RTL language ships.
export function Overflow(props: { from?: "end"; children: JSX.Element }) {
  const [scrollable, setScrollable] = createSignal<boolean>(false);
  const [tab_stop, setTabStop] = createSignal<HTMLElement | undefined>();

  let root!: HTMLDivElement;
  let scroller!: HTMLDivElement;
  let content!: HTMLDivElement;
  let slider!: SliderHandle;

  const focus_target = () => tab_stop() ?? scroller;
  const clipped = () => scrolls(scroller.scrollWidth - scroller.clientWidth);

  // `from="end"`: the end shows again on every change.
  const on_change = () => {
    if (props.from === "end") slider.scroll_quietly(scroller.scrollWidth);
    setScrollable(clipped());
  };

  const on_arrow = (event: KeyboardEvent) => {
    if (!clipped()) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    scroller.scrollBy({
      left: event.key === "ArrowRight" ? LINE_PX : -LINE_PX,
    });
    event.preventDefault();
  };

  onMount(() => {
    // shortcut: finds its host through the DOM, pass it in once a third kind of host appears.
    const stop = root.parentElement?.closest<HTMLElement>(TAB_STOP);
    setTabStop(stop ?? undefined);
    const listeners = new AbortController();
    const { signal } = listeners;
    // A click focuses the line even at -1: pass the focus on to the Tab stop.
    if (stop)
      scroller.addEventListener(
        "focus",
        () => {
          stop.focus({ preventScroll: true });
        },
        { signal },
      );
    focus_target().addEventListener("keydown", on_arrow, { signal });
    focus_target().addEventListener("focus", slider.reveal, { signal });
    focus_target().addEventListener("blur", slider.reveal, { signal });
    const resize_observer = new ResizeObserver(on_change);
    resize_observer.observe(scroller);
    resize_observer.observe(content);
    const text_observer = new MutationObserver(on_change);
    text_observer.observe(content, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    onCleanup(() => {
      listeners.abort();
      resize_observer.disconnect();
      text_observer.disconnect();
    });
  });

  return (
    <div ref={root} class="relative min-w-0">
      {/* A `div`, not a `p`: it may hold a heading. */}
      <div
        ref={scroller}
        data-testid="overflow"
        // Firefox and Chrome make a scrolled box a Tab stop by themselves.
        tabIndex={tab_stop() !== undefined ? -1 : scrollable() ? 0 : undefined}
        class="scrollbar-hidden overflow-x-auto overflow-y-hidden overscroll-x-contain text-nowrap"
      >
        <div ref={content} class="w-max">
          {props.children}
        </div>
      </div>

      <Slider
        axis="x"
        scroller={() => scroller}
        area={() => root}
        held={() => document.activeElement === focus_target()}
        ref={(handle) => (slider = handle)}
      />
    </div>
  );
}
