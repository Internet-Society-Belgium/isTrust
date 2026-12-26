/* global AbortController */
import { createSignal, JSX, onCleanup, onMount } from "solid-js";
import { TAB_STOP } from "../focus";
import { Slider, type SliderHandle } from "../slider";
import { LINE_PX } from "../slider/thumb";

// Clips a line of text at either end and fades the clipped side. Clipped text
// scrolls as any scrolled box does (a swipe, a sideways wheel or Shift and the
// wheel, a trackpad), with the arrow keys, or with a slider that shows under
// it on hover, tap or focus. With `from="end"`, it shows its end first.
// shortcut: assumes a left-to-right page (`scrollLeft` from 0 up); handle a
// negative `scrollLeft` once a right-to-left language ships.
export function Overflow(props: { from?: "end"; children: JSX.Element }) {
  const [overflowBegin, setOverflowBegin] = createSignal<boolean>(false);
  const [overflowEnd, setOverflowEnd] = createSignal<boolean>(false);
  // Inside a Tab stop already (a tip's word, a link, a button): that one takes
  // the arrow keys, and the line is no second Tab stop.
  const [tabStop, setTabStop] = createSignal<HTMLElement | undefined>();

  let root!: HTMLDivElement;
  let scroller!: HTMLDivElement;
  let content!: HTMLDivElement;
  let slider!: SliderHandle;

  // What takes the focus for the line.
  const focus_target = () => tabStop() ?? scroller;
  const max = () => scroller.scrollWidth - scroller.clientWidth;
  // Clipped, as last measured: it can scroll.
  const scrollable = () => overflowBegin() || overflowEnd();
  // One pixel of slack: scrolling can stop a fraction short of the end.
  const clipped = () => max() > 1;

  const measure = () => {
    setOverflowBegin(clipped() && scroller.scrollLeft > 0);
    setOverflowEnd(clipped() && scroller.scrollLeft < max() - 1);
  };

  // Its width and its text can change after it is drawn: a resized window, a
  // late font, a row updated in place (even with a text of the same width).
  // The end of a domain matters most: it shows again.
  const on_change = () => {
    if (props.from === "end") slider.scroll_quietly(scroller.scrollWidth);
    measure();
  };

  const on_arrow = (event: KeyboardEvent) => {
    // Unclipped, the keys are the page's.
    if (!clipped()) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    scroller.scrollBy({
      left: event.key === "ArrowRight" ? LINE_PX : -LINE_PX,
    });
    event.preventDefault();
  };

  onMount(() => {
    // shortcut: finds its host through the DOM, and the slider stops its
    // click for a Tip it sits in; pass the host in explicitly once a third
    // kind of host appears.
    const stop = root.parentElement?.closest<HTMLElement>(TAB_STOP);
    setTabStop(stop ?? undefined);
    const listening = new AbortController();
    const { signal } = listening;
    // A click focuses the line even at -1: the focus goes on to the Tab stop,
    // so it always rests there (its keys, Shift+Tab, its focus ring).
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
      listening.abort();
      resize_observer.disconnect();
      text_observer.disconnect();
    });
  });

  return (
    <div ref={root} class="relative min-w-0">
      <div
        classList={{
          "from-container bg-linear-to-r to-transparent": overflowBegin(),
        }}
        class="pointer-events-none absolute inset-y-0 left-0 h-full w-4 transition-colors"
      />

      {/* A `div`, not a `p`: it can hold the header's `h1`. */}
      <div
        ref={scroller}
        data-testid="overflow"
        // Inside a Tab stop, -1: Firefox and Chrome make a scrolled box a Tab
        // stop by themselves.
        tabIndex={tabStop() !== undefined ? -1 : scrollable() ? 0 : undefined}
        class="[scrollbar-width:none] overflow-x-auto overflow-y-hidden overscroll-x-contain text-nowrap [&::-webkit-scrollbar]:hidden"
        onScroll={measure}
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
