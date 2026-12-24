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
import { place_tip } from "./place";
import { in_triangle } from "./triangle";

// A hover shows the tip after this.
const HOVER_MS = 300;
// Out of the triangle toward a link, or resting in it, the tip goes after this.
const AIM_MS = 400;
// The pointer left the tip itself.
const LEAVE_MS = 150;

// A short text about what it wraps, the same with a mouse, a keyboard or a
// finger: it shows on hover, on keyboard focus, and on tap, and a tap's tip
// goes by itself once read. A link in it (to read more) is in reach of the
// pointer and of Tab; a list of things to click goes in a `Popover`.
export function Tip(props: {
  // What the tip says: any JSX. Screen readers get its text as the
  // description of what it wraps.
  content: JSX.Element;
  // What the tip is to what it wraps:
  // - "label": the name of an icon. Opens on tap; no Tab stop (the row's text
  //   says the same), but screen readers read it as the icon's name.
  // - "explanation": says what a word or a value means. Opens on tap, takes
  //   the keyboard focus, and is read as the description.
  // - "control": the name of a button or link that names itself. Opens on
  //   hover and focus only: a tap runs the control.
  kind: "label" | "explanation" | "control";
  // What it wraps is off (a disabled button): no tip.
  disabled?: boolean;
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

  const hide_in = (ms: number) => {
    clearTimeout(delay);
    delay = setTimeout(hide, ms);
  };

  // A tap has no "pointer leaves": the tip stays long enough to be read.
  const reading_time = () => 2500 + 60 * tip.textContent.length;

  const place = () => {
    const { x, y } = place_tip(
      trigger.getBoundingClientRect(),
      { width: tip.offsetWidth, height: tip.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
      trigger.closest('[role="dialog"]')?.getBoundingClientRect(),
    );
    tip.style.left = `${x.toString()}px`;
    tip.style.top = `${y.toString()}px`;
  };

  // Leaving the word for the tip's link, the pointer crosses a gap, often
  // diagonally. While it moves inside the triangle from where it left to the
  // tip's near edge, it is on its way: the tip stays. Out of it, or resting
  // in it, the tip goes.
  let left_at: { x: number; y: number } | undefined;

  const on_the_way = (event: PointerEvent) => {
    if (left_at === undefined || !open()) {
      stop_aiming();
      return;
    }
    const box = tip.getBoundingClientRect();
    const edge = left_at.y <= box.top ? box.top : box.bottom;
    if (
      in_triangle(
        event,
        left_at,
        { x: box.left, y: edge },
        { x: box.right, y: edge },
      )
    ) {
      hide_in(AIM_MS);
    } else {
      stop_aiming();
      hide();
    }
  };

  const stop_aiming = () => {
    left_at = undefined;
    document.removeEventListener("pointermove", on_the_way);
  };

  const follow = () => {
    if (open()) place();
  };

  const close_on_escape = (event: KeyboardEvent) => {
    if (event.key === "Escape") hide();
  };

  // The tip is drawn at the end of the page (`Portal`): inside it is not
  // inside `trigger`.
  const inside = (node: EventTarget | null) =>
    node instanceof Node &&
    (trigger.contains(node) || (open() && tip.contains(node)));

  const close_outside = (event: Event) => {
    if (!inside(event.target)) hide();
  };

  // Turned off while shown: a click on Previous reached the first search.
  createEffect(() => {
    if (props.disabled === true) hide();
  });

  onMount(() => {
    document.addEventListener("keydown", close_on_escape, { passive: true });
    document.addEventListener("pointerdown", close_outside, { passive: true });
    // Focus scrolls what it reaches into view, and the window can change
    // size: the tip follows.
    document.addEventListener("scroll", follow, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", follow, { passive: true });
  });

  onCleanup(() => {
    // Nothing was set up: `onMount` doesn't run on the server.
    if (isServer) return;
    clearTimeout(delay);
    stop_aiming();
    document.removeEventListener("keydown", close_on_escape);
    document.removeEventListener("pointerdown", close_outside);
    document.removeEventListener("scroll", follow, { capture: true });
    window.removeEventListener("resize", follow);
  });

  let pointer = "mouse";

  // A `span`, not a `div`: it may sit in a sentence, even inside a `p`.
  return (
    <span
      ref={trigger}
      class={props.class}
      tabIndex={props.kind === "explanation" ? 0 : undefined}
      role={props.kind === "label" ? "img" : undefined}
      aria-labelledby={props.kind === "label" ? id : undefined}
      aria-describedby={props.kind === "explanation" ? id : undefined}
      onPointerDown={(event) => {
        pointer = event.pointerType;
      }}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        // Back from the tip, or a new hover.
        stop_aiming();
        clearTimeout(delay);
        if (!open()) delay = setTimeout(show, HOVER_MS);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        if (open() && focusables().length > 0) {
          left_at = { x: event.clientX, y: event.clientY };
          document.addEventListener("pointermove", on_the_way, {
            passive: true,
          });
          hide_in(AIM_MS);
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
        if (props.kind === "control" || pointer === "mouse") return;
        if (open()) {
          hide();
        } else {
          show();
          hide_in(reading_time());
        }
      }}
    >
      {props.children}
      {/* Always there, hidden while closed: screen readers read it as the
          name or the description, and the content is drawn once. */}
      <Portal>
        <div
          ref={tip}
          id={id}
          hidden={!open()}
          data-testid="tip"
          class="bg-popover animate-fade-in fixed z-20 w-max max-w-[min(17rem,calc(100vw-1rem))] rounded-md px-2 py-1 text-left text-[13px] leading-4.5 font-normal wrap-anywhere text-slate-900 shadow-md"
          onPointerEnter={() => {
            stop_aiming();
            clearTimeout(delay);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") hide_in(LEAVE_MS);
          }}
          // A finger on the tip holds it; lifted, it reads on.
          onPointerDown={() => {
            clearTimeout(delay);
          }}
          onPointerUp={(event) => {
            if (event.pointerType !== "mouse") hide_in(reading_time());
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
