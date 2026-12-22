import { createSignal, JSX, onMount } from "solid-js";

// Clips a line of text at either end and fades the clipped side.
export function Overflow(props: { direction?: "rtl"; children: JSX.Element }) {
  const [overflowBegin, setOverflowBegin] = createSignal<boolean>(false);
  const [overflowEnd, setOverflowEnd] = createSignal<boolean>(false);

  let element!: HTMLDivElement;

  const computeOverflow = () => {
    setOverflowBegin(element.scrollLeft > 0);
    // One pixel of slack: scrolling can stop a fraction short of the end.
    setOverflowEnd(
      element.scrollLeft < element.scrollWidth - element.clientWidth - 1,
    );
  };

  onMount(() => {
    // Once, not on each scroll: the reader can still scroll back.
    if (props.direction === "rtl") {
      element.scrollBy(element.scrollWidth, 0);
    }
    computeOverflow();
  });

  return (
    <div class="relative min-w-0">
      <div
        classList={{
          "from-container bg-linear-to-r to-transparent": overflowBegin(),
        }}
        class="pointer-events-none absolute inset-y-0 left-0 h-full w-4 transition-colors"
      />

      {/* A `div`, not a `p`: it can hold the header's `h1`. Scrollable without
          hover, so touch can scroll it too. */}
      <div
        ref={element}
        class="[scrollbar-width:none] overflow-x-auto overflow-y-hidden text-nowrap [&::-webkit-scrollbar]:hidden"
        onScroll={() => {
          computeOverflow();
        }}
      >
        {props.children}
      </div>

      <div
        classList={{
          "from-container bg-linear-to-l to-transparent": overflowEnd(),
        }}
        class="pointer-events-none absolute inset-y-0 right-0 h-full w-4 transition-colors"
      />
    </div>
  );
}
