/* global AbortController, clearTimeout */
import {
  createEffect,
  createSignal,
  createUniqueId,
  JSX,
  onCleanup,
  onMount,
} from "solid-js";
import { Portal } from "solid-js/web";
import { TAB_STOP } from "../focus";
import { DIALOG } from "../layer";
import { in_view, place_tip } from "./place";
import { on_the_way_to } from "./triangle";

// A hover shows the tip after this.
const HOVER_MS = 300;
// Out of the triangle toward the tip, or resting in it, the tip goes after this.
const AIM_MS = 400;
// The pointer left the tip itself.
const LEAVE_MS = 150;

// A short text about what it wraps, the same with a mouse, a keyboard or a
// finger. Closed, it opens on a hover, on keyboard focus, or on a tap (or a
// screen reader's activation). Open, it stays until the pointer leaves both it
// and what it wraps (unless the keyboard's focus is on them), Escape, a press
// elsewhere, the focus leaving both, or a second click on a toggletip.
// The pointer can move onto it. A list of things to click goes in a `Popover`.
export function Tip(
  props: {
    // What the tip says: any JSX. Screen readers get its text as the name or
    // the description of what it wraps.
    content: JSX.Element;
    // What it wraps is off (a disabled button): no tip.
    disabled?: boolean;
    class?: string;
    // What it wraps.
    children: JSX.Element;
  } &
    // What the tip is to what it wraps:
    // - "label": the name of an icon, read by screen readers as its name. Opens
    //   on tap; a Tab stop only when `focusable` (a row's icon is none: the
    //   row's text says the same).
    // - "toggletip": what a word or a value means, maybe with a link to read
    //   more, in reach of the pointer and of Tab. What it wraps is a button
    //   that opens and closes it, described by it.
    // - "control": the name of a button or link that names itself. Opens on
    //   hover and focus only: a tap runs the control.
    (
      | {
          kind: "label";
          // A label nothing else on screen says (a flag's country): a Tab stop.
          focusable?: boolean;
        }
      | { kind: "toggletip" | "control" }
    ),
) {
  const [open, setOpen] = createSignal<boolean>(false);
  const id = createUniqueId();

  let trigger!: HTMLSpanElement;
  let tip!: HTMLDivElement;
  // The hover's wait to show, or the wait to hide.
  let timer: ReturnType<typeof setTimeout> | undefined;
  // A press on the tip is on its way: Safari and Firefox on macOS don't focus
  // a clicked link, so the focus leaves for nowhere before the click lands.
  let pressing = false;
  // A hover opened it: a click on what it wraps keeps it open.
  let by_hover = false;

  // What can take the focus in the tip, such as a link to read more.
  const focusables = () => [...tip.querySelectorAll<HTMLElement>(TAB_STOP)];

  const show = (hovered = false) => {
    if (props.disabled === true) return;
    clearTimeout(timer);
    by_hover = hovered;
    setOpen(true);
    place();
  };

  const hide = () => {
    clearTimeout(timer);
    // A press that ended off the tip.
    pressing = false;
    by_hover = false;
    setOpen(false);
  };

  const hide_in = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(hide, ms);
  };

  const place = () => {
    const box = trigger.getBoundingClientRect();
    const window_size = {
      width: window.innerWidth,
      height: window.innerHeight,
    };
    const popover = trigger.closest(DIALOG)?.getBoundingClientRect();
    // Out of view (scrolled away, or on its way in as the focus scrolls to
    // it), what it wraps has no tip to show, until it is back.
    tip.style.visibility = in_view(box, window_size, popover) ? "" : "hidden";
    const { x, y } = place_tip(
      box,
      { width: tip.offsetWidth, height: tip.offsetHeight },
      window_size,
      popover,
    );
    tip.style.left = `${x.toString()}px`;
    tip.style.top = `${y.toString()}px`;
  };

  // Leaving what it wraps for the tip, the pointer crosses a gap, often
  // diagonally. While it moves inside the triangle from where it left to the
  // tip's near edge, it is on its way: the tip stays. Out of it, or resting
  // in it, the tip goes.
  let left_at: { x: number; y: number } | undefined;

  const on_the_way = (event: PointerEvent) => {
    if (left_at === undefined) return;
    if (on_the_way_to(event, left_at, tip.getBoundingClientRect())) {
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

  // The tip is drawn at the end of the page (`Portal`): inside it is not
  // inside `trigger`.
  const inside = (node: EventTarget | null) =>
    node instanceof Node && (trigger.contains(node) || tip.contains(node));

  // The keyboard opened it, and its focus is still on what it wraps or in the
  // tip: a pointer passing by doesn't hide it.
  const held_by_keyboard = () =>
    !by_hover &&
    (trigger.matches(":focus-visible") ||
      tip.querySelector(":focus-visible") !== null);

  // The focus left for neither what it wraps nor the tip.
  const on_focus_out = (event: FocusEvent) => {
    if (!pressing && !inside(event.relatedTarget)) hide();
  };

  // Opens the tip, or closes a toggletip a click, a tap or the keyboard
  // opened. One a hover opened stays.
  const toggle = () => {
    if (props.kind === "toggletip" && open() && !by_hover) {
      hide();
      return;
    }
    show();
  };
  // A tap, a click, a screen reader's activation. A control runs instead.
  const on_click = () => {
    // The end of a text selection in what it wraps is no click.
    const selection = window.getSelection();
    if (
      selection?.isCollapsed === false &&
      trigger.contains(selection.anchorNode)
    )
      return;
    toggle();
  };
  // On the element itself, not Solid's listener on the page: iOS Safari sends
  // a tap's click only to an element that listens.
  onMount(() => {
    if (props.kind !== "control") trigger.addEventListener("click", on_click);
  });

  // Turned off while shown: a click on Previous reached the first search.
  createEffect(() => {
    if (props.disabled === true) hide();
  });

  // Only while it is open, the page closes it (Escape, a press elsewhere) and
  // moves it (focus scrolls what it reaches into view, the window resizes).
  // A press on the tip ends wherever it is released.
  createEffect(() => {
    if (!open()) return;
    const listening = new AbortController();
    const { signal } = listening;
    // In the capture phase, so it comes before a `Popover`'s: Escape closes
    // the innermost layer only, and gives the focus back to what it wraps.
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape") return;
        // Escape goes on to the layer the user is in when the tip is not in
        // it (a hover outside the popover that has the focus), or out of view.
        const dialog = document.activeElement?.closest(DIALOG);
        const in_focused_layer =
          !(dialog instanceof Element) || dialog.contains(trigger);
        if (in_focused_layer && tip.style.visibility !== "hidden")
          event.preventDefault();
        if (tip.contains(document.activeElement)) trigger.focus();
        hide();
      },
      { capture: true, signal },
    );
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (!inside(event.target)) hide();
      },
      { passive: true, signal },
    );
    const released = () => {
      pressing = false;
    };
    for (const type of ["pointerup", "pointercancel"])
      document.addEventListener(type, released, { capture: true, signal });
    document.addEventListener("scroll", place, {
      capture: true,
      passive: true,
      signal,
    });
    window.addEventListener("resize", place, { passive: true, signal });
    onCleanup(() => {
      stop_aiming();
      listening.abort();
    });
  });

  onCleanup(() => {
    clearTimeout(timer);
  });

  // What what it wraps is to screen readers.
  const roles = (): JSX.HTMLAttributes<HTMLSpanElement> => {
    if (props.kind === "label")
      return {
        role: "img",
        "aria-labelledby": id,
        tabIndex: props.focusable === true ? 0 : undefined,
      };
    if (props.kind === "control") return {};
    return {
      tabIndex: 0,
      role: "button",
      "aria-describedby": id,
      "aria-expanded": open(),
    };
  };

  // A `span`, not a `div`: it may sit in a sentence, even inside a `p`.
  return (
    <span
      ref={trigger}
      data-testid="tip-trigger"
      class={props.class}
      {...roles()}
      // A mouse or a pen hovers; a finger only taps.
      // shortcut: a pen that can't hover leaves right after its tap, so its
      // tip goes after the aim's wait; treat that pen as a finger if it shows.
      onPointerEnter={(event) => {
        if (event.pointerType === "touch") return;
        // Back from the tip, or a new hover.
        stop_aiming();
        clearTimeout(timer);
        if (!open())
          timer = setTimeout(() => {
            show(true);
          }, HOVER_MS);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "touch") return;
        // Before its hover's wait was over.
        if (!open()) {
          hide();
          return;
        }
        if (held_by_keyboard()) return;
        left_at = { x: event.clientX, y: event.clientY };
        document.addEventListener("pointermove", on_the_way, {
          passive: true,
        });
        hide_in(AIM_MS);
      }}
      onFocusIn={(event) => {
        // The keyboard's focus only: a tap focuses too, and shows on click.
        if (event.target.matches(":focus-visible")) show();
      }}
      onFocusOut={on_focus_out}
      onKeyDown={(event) => {
        // Its own keys only, from it or from the line in it (a click focuses
        // that line). A key in the tip (Enter on its link, even in a nested
        // tip) reaches here too: Solid passes the tip's events on to where the
        // `Portal` sits, which is outside `trigger` in the page.
        if (!(event.target instanceof Node) || !trigger.contains(event.target))
          return;
        // A toggletip's button opens and closes it.
        if (
          props.kind === "toggletip" &&
          (event.key === "Enter" || event.key === " ")
        ) {
          event.preventDefault();
          toggle();
          return;
        }
        // Tab goes on into the tip's links, which are drawn elsewhere.
        if (event.key !== "Tab" || event.shiftKey || !open()) return;
        const first = focusables().at(0);
        if (first === undefined) return;
        event.preventDefault();
        first.focus();
      }}
    >
      {props.children}
      {/* Always there, hidden while closed: screen readers read it as the
          name or the description, and the content is drawn once. */}
      <Portal>
        <div
          ref={tip}
          id={id}
          // A toggletip's is no `tooltip`: it may hold a link.
          role={props.kind === "toggletip" ? undefined : "tooltip"}
          // A `Popover` it sits in keeps open on a press on it (`TIP`, kit/layer.ts).
          data-tip
          hidden={!open()}
          data-testid="tip"
          class="bg-popover animate-fade-in fixed z-20 w-max max-w-[min(17rem,calc(100vw-1rem))] rounded-md px-2 py-1 text-left text-[13px] leading-4.5 font-normal wrap-anywhere text-slate-900 shadow-md"
          onPointerEnter={() => {
            stop_aiming();
            clearTimeout(timer);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType !== "touch" && !held_by_keyboard())
              hide_in(LEAVE_MS);
          }}
          onPointerDown={() => {
            pressing = true;
          }}
          onFocusOut={on_focus_out}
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
