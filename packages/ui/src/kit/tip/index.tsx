/* global clearTimeout */
import {
  createEffect,
  createSignal,
  createUniqueId,
  JSX,
  onCleanup,
  onMount,
  Show,
} from "solid-js";
import { isServer, Portal } from "solid-js/web";
import { IconArrowUpRight } from "../icon";
import { in_triangle } from "./triangle";

// A short text about what it wraps, the same with a mouse, a keyboard or a
// finger: it shows on hover, on keyboard focus, and on tap, and a tap's tip
// goes by itself once read. It may end with a link to read more; the rest is
// read-only, and a list of things to click goes in a `Popover`.
export function Tip(props: {
  text: string;
  // Opens on tap too. Off for a button: a tap runs the button.
  tap?: boolean;
  // Takes the keyboard focus itself: off when it wraps something that does.
  focusable?: boolean;
  // What it wraps is off (a disabled button): no tip.
  disabled?: boolean;
  // The text is the name of what it wraps: not described again, or a
  // screen reader would read it twice.
  names?: boolean;
  link?: { href: string; label: string };
  class?: string;
  children: JSX.Element;
}) {
  const [open, setOpen] = createSignal<boolean>(false);
  const id = createUniqueId();

  let trigger!: HTMLSpanElement;
  let tip!: HTMLDivElement;
  let link: HTMLAnchorElement | undefined;
  let delay: ReturnType<typeof setTimeout> | undefined;

  const show = () => {
    if (props.disabled === true) return;
    clearTimeout(delay);
    setOpen(true);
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
  const readingTime = () =>
    2500 + 60 * (props.text.length + (props.link?.label.length ?? 0));

  // Under what it wraps, or over it when the window has no room below; never
  // past the window's edges.
  const place = () => {
    const margin = 8;
    const rect = trigger.getBoundingClientRect();
    const below = rect.bottom + margin + tip.offsetHeight < window.innerHeight;
    const x = Math.max(
      margin,
      Math.min(
        rect.left + rect.width / 2 - tip.offsetWidth / 2,
        window.innerWidth - tip.offsetWidth - margin,
      ),
    );
    tip.style.left = `${x.toString()}px`;
    tip.style.top = `${(below ? rect.bottom + 6 : rect.top - 6 - tip.offsetHeight).toString()}px`;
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
        if (props.link !== undefined && open()) {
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
        // Tab goes on into the tip's link, which is drawn elsewhere.
        if (event.key !== "Tab" || event.shiftKey || !open()) return;
        if (link === undefined || event.target !== trigger) return;
        event.preventDefault();
        link.focus();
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
      {/* Always there, for screen readers; the tip on screen repeats it. */}
      <Show when={props.names !== true}>
        <span id={id} class="sr-only">
          {props.text}
        </span>
      </Show>
      <Show when={open()}>
        <Portal>
          <div
            ref={tip}
            data-testid="tip"
            classList={{ "pointer-events-none": props.link === undefined }}
            class="bg-popover ring-border animate-fade-in fixed z-20 w-max max-w-[min(16rem,calc(100vw-1rem))] rounded-md px-2.5 py-1.5 text-left text-[13px] leading-snug font-normal wrap-anywhere text-slate-900 shadow-md ring"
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
          >
            <span aria-hidden="true">{props.text}</span>
            <Show when={props.link}>
              {(target) => (
                <a
                  ref={link}
                  href={target().href}
                  target="_blank"
                  class="group text-muted mt-1 flex w-fit items-center gap-0.75 text-[11.5px] leading-4.25"
                  onKeyDown={(event) => {
                    // Back to the word, then on as if the tip were not there.
                    if (event.key !== "Tab") return;
                    trigger.focus();
                    if (event.shiftKey) event.preventDefault();
                    else hide();
                  }}
                >
                  <span class="underline-offset-2 group-hover:underline">
                    {target().label}
                  </span>
                  <span class="flex-none text-[9px]">
                    <IconArrowUpRight />
                  </span>
                </a>
              )}
            </Show>
          </div>
        </Portal>
      </Show>
    </span>
  );
}
