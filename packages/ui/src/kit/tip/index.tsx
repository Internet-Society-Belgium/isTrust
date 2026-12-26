/* global AbortController, clearTimeout */
import {
  createEffect,
  createSignal,
  createUniqueId,
  JSX,
  onCleanup,
  onMount,
} from "solid-js";
import { createOverlay } from "../overlay";
import { in_view, place } from "../place";
import { initial, step, TipEffect, TipEvent } from "./policy";
import { on_the_way_to } from "./triangle";

// From the window's edges, and between the tip and what it wraps.
const MARGIN = 8;
const GAP = 6;

// A short text about what it wraps, the same with a mouse, a keyboard or a
// finger. Closed, it opens on a hover, on keyboard focus, or on a tap (or a
// screen reader's activation). Open, it stays until the pointer leaves both it
// and what it wraps (unless a click or a tap opened it, or the keyboard's focus
// is on them), Escape, a press elsewhere, the focus leaving both, a second
// click, or another tip opening.
// The pointer can move onto it. A list of things to click goes in a `Popover`.
// When it opens and closes is `policy.ts`; this turns the page's events into
// the policy's, and does what the policy says.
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
  // Read once: no tip changes its kind.
  // eslint-disable-next-line solid/reactivity
  let state = initial(props.kind);
  const [open, setOpen] = createSignal<boolean>(false);
  const id = createUniqueId();

  let trigger!: HTMLSpanElement;
  let tip!: HTMLDivElement;
  // The policy's one wait.
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Where the pointer left what it wraps, for the triangle to the tip.
  let left_at = { x: 0, y: 0 };
  // The policy is moving the focus back to what it wraps.
  let moving_focus = false;

  const dispatch = (event: TipEvent) => {
    const next = step(state, event);
    state = next.state;
    setOpen(state.open);
    for (const effect of next.effects) run(effect);
  };

  const run = (effect: TipEffect) => {
    switch (effect.type) {
      case "wait":
        clearTimeout(timer);
        timer = setTimeout(() => {
          dispatch(effect.then);
        }, effect.ms);
        return;
      case "cancel_wait":
        clearTimeout(timer);
        return;
      case "track_aim":
        if (effect.on)
          document.addEventListener("pointermove", on_the_way, {
            passive: true,
          });
        else document.removeEventListener("pointermove", on_the_way);
        return;
      case "focus_trigger":
        // The focus it moves back itself opens nothing.
        moving_focus = true;
        trigger.focus();
        moving_focus = false;
        return;
    }
  };

  // Centred under what it wraps, or over it when it doesn't fit below and
  // there is more room above; never past the window's edges, nor the sides
  // of the popover it sits in when it fits between them.
  const place_tip = (popover?: DOMRect) => {
    const box = trigger.getBoundingClientRect();
    const window_size = {
      width: window.innerWidth,
      height: window.innerHeight,
    };
    // Out of view (scrolled away, or on its way in as the focus scrolls to
    // it), what it wraps has no tip to show, until it is back.
    tip.style.visibility = in_view(box, window_size, popover) ? "" : "hidden";
    const { x, y } = place(
      box,
      { width: tip.offsetWidth, height: tip.offsetHeight },
      window_size,
      { margin: MARGIN, gap: GAP, within: popover },
    );
    tip.style.left = `${x.toString()}px`;
    tip.style.top = `${y.toString()}px`;
  };

  // Leaving what it wraps for the tip, the pointer crosses a gap, often
  // diagonally. While it moves inside the triangle from where it left to the
  // tip's near edge, it is on its way.
  const on_the_way = (event: PointerEvent) => {
    dispatch({
      type: "aim_move",
      toward: on_the_way_to(event, left_at, tip.getBoundingClientRect()),
    });
  };

  // The keyboard's focus is on what it wraps or in the tip.
  const held = () =>
    trigger.matches(":focus-visible") ||
    tip.querySelector(":focus-visible") !== null;

  // While it is open, Escape and a press elsewhere close it, and the page
  // moves it (focus scrolls what it reaches into view, the window resizes).
  createOverlay(open, {
    trigger: () => trigger,
    box: () => tip,
    place: place_tip,
    tip: true,
    escapable: () => tip.style.visibility !== "hidden",
    close: (reason) => {
      dispatch(
        reason === "escape"
          ? {
              type: "escape",
              focus_in_tip: tip.contains(document.activeElement),
            }
          : { type: "outside_press" },
      );
    },
  });

  // A tip nested in it is in it too. Tab out of it goes on past what it wraps.
  const on_focus_out = (event: FocusEvent) => {
    const to = event.relatedTarget;
    dispatch({
      type: "focus_out",
      to_inside:
        to instanceof Node && (trigger.contains(to) || tip.contains(to)),
    });
  };

  const on_focus_in = (event: FocusEvent) => {
    if (moving_focus) return;
    dispatch({
      type: "focus_in",
      keyboard: (event.target as Element).matches(":focus-visible"),
    });
  };

  // A tap, a click, a screen reader's activation.
  const on_click = () => {
    // The end of a text selection in what it wraps is no click.
    const selection = window.getSelection();
    dispatch({
      type: "click",
      selecting:
        selection?.isCollapsed === false &&
        trigger.contains(selection.anchorNode),
    });
  };
  // On the element itself, not Solid's listener on the page: iOS Safari sends
  // a tap's click only to an element that listens.
  onMount(() => {
    if (props.kind !== "control") trigger.addEventListener("click", on_click);
  });

  createEffect(() => {
    dispatch({ type: "disabled", value: props.disabled === true });
  });

  // Only while it is open, a press on the tip ends wherever it is released.
  createEffect(() => {
    if (!open()) return;
    const listening = new AbortController();
    const released = () => {
      dispatch({ type: "release" });
    };
    for (const type of ["pointerup", "pointercancel"])
      document.addEventListener(type, released, {
        capture: true,
        signal: listening.signal,
      });
    onCleanup(() => {
      // Closed, or gone while open.
      document.removeEventListener("pointermove", on_the_way);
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

  // `span`s, not `div`s: they may sit in a sentence, even inside a `p`.
  return (
    <>
      <span
        ref={trigger}
        data-testid="tip-trigger"
        class={props.class}
        {...roles()}
        // A mouse or a pen hovers; a finger only taps.
        // shortcut: a pen that can't hover leaves right after its tap, so its
        // tip goes after the aim's wait; treat that pen as a finger if it shows.
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") dispatch({ type: "hover_enter" });
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "touch") return;
          left_at = { x: event.clientX, y: event.clientY };
          dispatch({ type: "hover_leave", held: held() });
        }}
        onFocusIn={on_focus_in}
        onFocusOut={on_focus_out}
        onKeyDown={(event) => {
          // Its own keys only, not those of what it wraps (a link).
          if (event.target !== trigger) return;
          // A toggletip's button opens and closes it.
          if (
            props.kind === "toggletip" &&
            (event.key === "Enter" || event.key === " ")
          ) {
            event.preventDefault();
            dispatch({ type: "activate_key" });
          }
        }}
      >
        {props.children}
      </span>
      {/* Always there, hidden while closed (a `popover` shows only when open):
        screen readers read it as the name or the description, and the content
        is drawn once. Beside what it wraps, not in it: it is no part of its
        name, and no link in a button. The page's overlays close it, not the
        browser (`manual`). */}
      <span
        ref={tip}
        id={id}
        // A toggletip's is no `tooltip`: it may hold a link.
        role={props.kind === "toggletip" ? undefined : "tooltip"}
        popover="manual"
        data-testid="tip"
        // A popover's own inset, margin and border are the browser's. It
        // inherits what it sits in (a line that doesn't wrap, a help
        // cursor): it sets its own. High contrast drops the shadow: a border
        // draws its edge instead.
        class="bg-popover animate-fade-in fixed inset-auto m-0 w-max max-w-[min(17rem,calc(100vw-1rem))] cursor-auto overflow-visible rounded-md border-0 px-2 py-1 text-left text-[13px] leading-4.5 font-normal tracking-normal wrap-anywhere whitespace-normal text-slate-900 normal-case not-italic shadow-md forced-colors:border forced-colors:border-[CanvasText]"
        onPointerEnter={() => {
          dispatch({ type: "tip_enter" });
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch")
            dispatch({ type: "tip_leave", held: held() });
        }}
        onPointerDown={() => {
          dispatch({ type: "tip_press" });
        }}
        onFocusIn={on_focus_in}
        onFocusOut={on_focus_out}
      >
        {props.content}
      </span>
    </>
  );
}
