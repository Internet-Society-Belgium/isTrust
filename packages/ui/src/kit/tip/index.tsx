/* global clearTimeout */
import {
  createSignal,
  createUniqueId,
  JSX,
  onCleanup,
  onMount,
  Show,
} from "solid-js";
import { isServer, Portal } from "solid-js/web";

// A short text about what it wraps, the same with a mouse, a keyboard or a
// finger: it shows on hover, on keyboard focus, and on tap. Read-only: a text
// with a link goes in a `Popover`.
export function Tip(props: {
  text: string;
  // Opens on tap too. Off for a button: a tap runs the button.
  tap?: boolean;
  // Takes the keyboard focus itself: off when it wraps something that does.
  focusable?: boolean;
  class?: string;
  children: JSX.Element;
}) {
  const [open, setOpen] = createSignal<boolean>(false);
  const id = createUniqueId();

  let trigger!: HTMLDivElement;
  let tip!: HTMLDivElement;
  let delay: ReturnType<typeof setTimeout> | undefined;

  const show = () => {
    clearTimeout(delay);
    setOpen(true);
    place();
  };

  const hide = () => {
    clearTimeout(delay);
    setOpen(false);
  };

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

  const follow = () => {
    if (open()) place();
  };

  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key === "Escape") hide();
  };

  const closeOutside = (event: Event) => {
    if (!trigger.contains(event.target as Node | null)) hide();
  };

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
    document.removeEventListener("keydown", closeOnEscape);
    document.removeEventListener("pointerdown", closeOutside);
    document.removeEventListener("scroll", follow, { capture: true });
  });

  let pointer = "mouse";

  return (
    <div
      ref={trigger}
      class={props.class}
      tabIndex={props.focusable === true ? 0 : undefined}
      aria-describedby={id}
      onPointerDown={(event) => {
        pointer = event.pointerType;
      }}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        clearTimeout(delay);
        delay = setTimeout(show, 300);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") hide();
      }}
      onFocusIn={(event) => {
        // The keyboard's focus only: a tap focuses too, and toggles on click.
        if (event.target.matches(":focus-visible")) show();
      }}
      onFocusOut={hide}
      onClick={() => {
        // A mouse has hover already.
        if (props.tap !== true || pointer === "mouse") return;
        if (open()) hide();
        else show();
      }}
    >
      {props.children}
      {/* Always there, for screen readers; the tip on screen repeats it. */}
      <span id={id} class="sr-only">
        {props.text}
      </span>
      <Show when={open()}>
        <Portal>
          <div
            ref={tip}
            aria-hidden="true"
            data-testid="tip"
            class="bg-popover ring-border animate-fade-in pointer-events-none fixed z-20 w-max max-w-[min(16rem,calc(100vw-1rem))] rounded-md px-2.5 py-1.5 text-left text-[13px] leading-snug font-normal wrap-anywhere text-slate-900 shadow-lg ring"
          >
            {props.text}
          </div>
        </Portal>
      </Show>
    </div>
  );
}
