/* global clearTimeout */
import {
  createEffect,
  createSignal,
  createUniqueId,
  JSX,
  onCleanup,
  onMount,
} from "solid-js";
import { isServer, Portal } from "solid-js/web";
import { in_triangle } from "./triangle";

// A short text about what it wraps, the same with a mouse, a keyboard or a
// finger: it shows on hover, on keyboard focus, and on tap, and a tap's tip
// goes by itself once read. A link in it (to read more) is in reach of the
// pointer and of Tab; a list of things to click goes in a `Popover`.
export function Tip(props: {
  // What the tip says: any JSX. Screen readers get its text as the
  // description of what it wraps.
  content: JSX.Element;
  // Opens on tap too. Off for a button: a tap runs the button.
  tap?: boolean;
  // Takes the keyboard focus itself: off when it wraps something that does.
  focusable?: boolean;
  // What it wraps is off (a disabled button): no tip.
  disabled?: boolean;
  // The tip is the name of what it wraps: not described again, or a
  // screen reader would read it twice.
  names?: boolean;
  class?: string;
  // What it wraps.
  children: JSX.Element;
}) {
  const [open, setOpen] = createSignal<boolean>(false);
  const id = createUniqueId();

  let trigger!: HTMLSpanElement;
  let tip!: HTMLDivElement;
  let delay: ReturnType<typeof setTimeout> | undefined;

  // What can take the focus in the tip, such as a link to read more.
  const focusables = () => [
    ...tip.querySelectorAll<HTMLElement>("a[href], button, [tabindex]"),
  ];

  const show = () => {
    if (props.disabled === true) return;
    clearTimeout(delay);
    setOpen(true);
    // Nothing to click: the pointer goes through, to what is under the tip.
    tip.classList.toggle("pointer-events-none", focusables().length === 0);
    place();
  };

  const hide = () => {
    clearTimeout(delay);
    setOpen(false);
  };

  const hideIn = (ms: number) => {
    clearTimeout(delay);
    delay = setTimeout(hide, ms);
  };

  // A tap has no "pointer leaves": the tip stays long enough to be read.
  const readingTime = () => 2500 + 60 * tip.textContent.length;

  // Centred under what it wraps, or over it when there is more room above;
  // never past the window's edges, nor a popover's when it fits in it.
  const place = () => {
    const margin = 8;
    const rect = trigger.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = tip;
    const popover = trigger.closest('[role="dialog"]')?.getBoundingClientRect();
    const [left, right] =
      popover !== undefined && popover.width >= width
        ? [popover.left, popover.right]
        : [margin, window.innerWidth - margin];
    const below =
      rect.bottom + 6 + height + margin <= window.innerHeight ||
      window.innerHeight - rect.bottom >= rect.top;
    const x = Math.max(
      left,
      Math.min(rect.left + rect.width / 2 - width / 2, right - width),
    );
    const y = Math.max(
      margin,
      Math.min(
        below ? rect.bottom + 6 : rect.top - 6 - height,
        window.innerHeight - height - margin,
      ),
    );
    tip.style.left = `${x.toString()}px`;
    tip.style.top = `${y.toString()}px`;
  };

  // Leaving the word for the tip's link, the pointer crosses a gap, often
  // diagonally. While it moves inside the triangle from where it left to the
  // tip's near edge, it is on its way: the tip stays. Out of it, or resting
  // in it, the tip goes.
  let leftAt: { x: number; y: number } | undefined;

  const onTheWay = (event: PointerEvent) => {
    if (leftAt === undefined || !open()) {
      stopAiming();
      return;
    }
    const box = tip.getBoundingClientRect();
    const edge = leftAt.y <= box.top ? box.top : box.bottom;
    if (
      in_triangle(
        event,
        leftAt,
        { x: box.left, y: edge },
        { x: box.right, y: edge },
      )
    ) {
      hideIn(400);
    } else {
      stopAiming();
      hide();
    }
  };

  const stopAiming = () => {
    leftAt = undefined;
    document.removeEventListener("pointermove", onTheWay);
  };

  const follow = () => {
    if (open()) place();
  };

  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key === "Escape") hide();
  };

  // The tip is drawn at the end of the page (`Portal`): inside it is not
  // inside `trigger`.
  const inside = (node: EventTarget | null) =>
    node instanceof Node &&
    (trigger.contains(node) || (open() && tip.contains(node)));

  const closeOutside = (event: Event) => {
    if (!inside(event.target)) hide();
  };

  // Turned off while shown: a click on Previous reached the first search.
  createEffect(() => {
    if (props.disabled === true) hide();
  });

  onMount(() => {
    document.addEventListener("keydown", closeOnEscape, { passive: true });
    document.addEventListener("pointerdown", closeOutside, { passive: true });
    // Focus scrolls what it reaches into view: the tip follows.
    document.addEventListener("scroll", follow, {
      capture: true,
      passive: true,
    });
  });

  onCleanup(() => {
    // Nothing was set up: `onMount` doesn't run on the server.
    if (isServer) return;
    clearTimeout(delay);
    stopAiming();
    document.removeEventListener("keydown", closeOnEscape);
    document.removeEventListener("pointerdown", closeOutside);
    document.removeEventListener("scroll", follow, { capture: true });
  });

  let pointer = "mouse";

  // A `span`, not a `div`: it may sit in a sentence, even inside a `p`.
  return (
    <span
      ref={trigger}
      class={props.class}
      tabIndex={props.focusable === true ? 0 : undefined}
      aria-describedby={props.names === true ? undefined : id}
      onPointerDown={(event) => {
        pointer = event.pointerType;
      }}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        // Back from the tip, or a new hover.
        stopAiming();
        clearTimeout(delay);
        if (!open()) delay = setTimeout(show, 300);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        if (open() && focusables().length > 0) {
          leftAt = { x: event.clientX, y: event.clientY };
          document.addEventListener("pointermove", onTheWay, { passive: true });
          hideIn(400);
        } else {
          hide();
        }
      }}
      onFocusIn={(event) => {
        // The keyboard's focus only: a tap focuses too, and toggles on click.
        if (event.target.matches(":focus-visible")) show();
      }}
      onFocusOut={(event) => {
        if (!inside(event.relatedTarget)) hide();
      }}
      onKeyDown={(event) => {
        // Tab goes on into the tip's links, which are drawn elsewhere.
        if (event.key !== "Tab" || event.shiftKey || !open()) return;
        const first = focusables().at(0);
        if (first === undefined || event.target !== trigger) return;
        event.preventDefault();
        first.focus();
      }}
      onClick={() => {
        // A mouse has hover already.
        if (props.tap !== true || pointer === "mouse") return;
        if (open()) {
          hide();
        } else {
          show();
          hideIn(readingTime());
        }
      }}
    >
      {props.children}
      {/* Always there, hidden while closed: screen readers read it as the
          description, and the content is drawn once. */}
      <Portal>
        <div
          ref={tip}
          id={id}
          hidden={!open()}
          data-testid="tip"
          class="bg-popover animate-fade-in fixed z-20 w-max max-w-[min(17rem,calc(100vw-1rem))] rounded-md px-[9px] py-[5px] text-left text-[13px] leading-4.5 font-normal wrap-anywhere text-slate-900 shadow-[0_2px_8px_rgb(15_23_42/0.14),0_0_1px_rgb(15_23_42/0.2)]"
          onPointerEnter={() => {
            stopAiming();
            clearTimeout(delay);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") hideIn(150);
          }}
          // A finger on the tip holds it; lifted, it reads on.
          onPointerDown={() => {
            clearTimeout(delay);
          }}
          onPointerUp={(event) => {
            if (event.pointerType !== "mouse") hideIn(readingTime());
          }}
          onFocusOut={(event) => {
            if (!inside(event.relatedTarget)) hide();
          }}
          onKeyDown={(event) => {
            // Out of the tip's ends, back to what it wraps, then on as if the
            // tip were not there.
            if (event.key !== "Tab") return;
            const all = focusables();
            const end = event.shiftKey ? all.at(0) : all.at(-1);
            if (event.target !== end) return;
            trigger.focus();
            if (event.shiftKey) event.preventDefault();
            else hide();
          }}
        >
          {props.content}
        </div>
      </Portal>
    </span>
  );
}
