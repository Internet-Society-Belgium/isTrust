import { createSignal, JSX, onMount } from "solid-js";

// Clips a line of text at either end and fades the clipped side.
export function Overflow(props: { direction?: "rtl"; children: JSX.Element }) {
  const [overflowBegin, setOverflowBegin] = createSignal<boolean>(false);
  const [overflowEnd, setOverflowEnd] = createSignal<boolean>(false);

  let element!: HTMLParagraphElement;

  const computeOverflow = () => {
    if (element.scrollWidth <= element.clientWidth) return;

    if (props.direction === "rtl") {
      element.scrollBy(element.scrollWidth, 0);
    }

    setOverflowBegin(element.scrollLeft > 0);
    // One pixel of slack: scrolling can stop a fraction short of the end.
    setOverflowEnd(
      element.scrollLeft < element.scrollWidth - element.clientWidth - 1,
    );
  };

  onMount(() => {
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

      <p
        ref={element}
        class="overflow-x-hidden overflow-y-hidden text-nowrap hover:overflow-x-auto [&::-webkit-scrollbar]:hidden"
        onScroll={() => {
          computeOverflow();
        }}
      >
        {props.children}
      </p>

      <div
        classList={{
          "from-container bg-linear-to-l to-transparent": overflowEnd(),
        }}
        class="pointer-events-none absolute inset-y-0 right-0 h-full w-4 transition-colors"
      />
    </div>
  );
}
