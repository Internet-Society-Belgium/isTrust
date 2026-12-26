/* global AbortController */
import { createSignal, onCleanup, onMount } from "solid-js";
import { fade_of } from "./edges";

// How deep a fade is, and how far the box scrolls before it is at its full
// strength.
const REACH = 16;

// The fades over the clipped sides of a box that scrolls, under a line (`x`,
// its left and right) or down (`y`, its top and bottom), in the page's
// colour. Each grows as the box scrolls away from its side, so it comes and
// goes with the scroll; a jump (a page, Home) eases.
export function Fades(props: {
  axis: "x" | "y";
  // The box that scrolls; its first child is what it scrolls.
  scroller: () => HTMLElement;
  // Inside a box with rounded corners (`rounded-xl`): the fades follow them.
  rounded?: boolean;
}) {
  const [edges, setEdges] = createSignal({ start: 0, end: 0 });
  // Read once: no box changes its axis.
  // eslint-disable-next-line solid/reactivity
  const x = props.axis === "x";

  onMount(() => {
    const scroller = props.scroller();
    const measure = () => {
      setEdges(
        x
          ? fade_of(
              scroller.scrollLeft,
              scroller.scrollWidth - scroller.clientWidth,
              REACH,
            )
          : fade_of(
              scroller.scrollTop,
              scroller.scrollHeight - scroller.clientHeight,
              REACH,
            ),
      );
    };
    const listening = new AbortController();
    scroller.addEventListener("scroll", measure, {
      passive: true,
      signal: listening.signal,
    });
    // Its size and what it scrolls can change after it is drawn.
    const resize_observer = new ResizeObserver(measure);
    resize_observer.observe(scroller);
    if (scroller.firstElementChild)
      resize_observer.observe(scroller.firstElementChild);
    measure();
    onCleanup(() => {
      listening.abort();
      resize_observer.disconnect();
    });
  });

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
    </>
  );
}
