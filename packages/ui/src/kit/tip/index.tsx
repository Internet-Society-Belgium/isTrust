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
import { DIALOG, open_overlay, OverlayHandle } from "../overlay";
import { in_view, place_tip } from "./place";
import { initial, step, TipEffect, TipEvent } from "./policy";
import { on_the_way_to } from "./triangle";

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
    const was_open = state.open;
    const next = step(state, event);
    state = next.state;
    setOpen(state.open);
    // In the top layer while open: over any stacking context of the page.
    if (state.open && !was_open) {
      tip.showPopover();
      place();
    }
    if (!state.open && was_open) tip.hidePopover();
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

  // What can take the focus in the tip, such as a link to read more.
  const focusables = () => [...tip.querySelectorAll<HTMLElement>(TAB_STOP)];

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
  // tip's near edge, it is on its way.
  const on_the_way = (event: PointerEvent) => {
    dispatch({
      type: "aim_move",
      toward: on_the_way_to(event, left_at, tip.getBoundingClientRect()),
    });
  };

  // The tip is drawn at the end of the page (`Portal`): inside it is not
  // inside `trigger`.
  const inside = (node: unknown) =>
    node instanceof Node && (trigger.contains(node) || tip.contains(node));

  // The keyboard's focus is on what it wraps or in the tip.
  const held = () =>
    trigger.matches(":focus-visible") ||
    tip.querySelector(":focus-visible") !== null;

  // While it is open: the overlay holds a tip nested in it too.
  let overlay: OverlayHandle | undefined;

  const on_focus_out = (event: FocusEvent) => {
    dispatch({
      type: "focus_out",
      to_inside:
        inside(event.relatedTarget) ||
        overlay?.holds(event.relatedTarget) === true,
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

  // Only while it is open, Escape and a press elsewhere close it (an overlay),
  // and the page moves it (focus scrolls what it reaches into view, the window
  // resizes). A press on the tip ends wherever it is released.
  createEffect(() => {
    if (!open()) return;
    const opened = open_overlay({
      anchor: trigger,
      contains: inside,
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
    overlay = opened;
    const listening = new AbortController();
    const { signal } = listening;
    const released = () => {
      dispatch({ type: "release" });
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
      // Closed, or gone while open.
      document.removeEventListener("pointermove", on_the_way);
      opened.remove();
      overlay = undefined;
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
        if (event.pointerType !== "touch") dispatch({ type: "hover_enter" });
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "touch") return;
        left_at = { x: event.clientX, y: event.clientY };
        dispatch({ type: "hover_leave", held: held() });
      }}
      onFocusIn={(event) => {
        if (moving_focus) return;
        // Also the tip's, which Solid passes on to where the `Portal` sits.
        dispatch({
          type: "focus_in",
          keyboard: event.target.matches(":focus-visible"),
        });
      }}
      onFocusOut={on_focus_out}
      onKeyDown={(event) => {
        // Its own keys only. A key in the tip (Enter on its link, even in a
        // nested tip) reaches here too: Solid passes the tip's events on to
        // where the `Portal` sits.
        if (event.target !== trigger) return;
        // A toggletip's button opens and closes it.
        if (
          props.kind === "toggletip" &&
          (event.key === "Enter" || event.key === " ")
        ) {
          event.preventDefault();
          dispatch({ type: "activate_key" });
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
      {/* Always there, hidden while closed (a `popover` shows only when
          open): screen readers read it as the name or the description, and
          the content is drawn once. The page's overlays close it, not the
          browser (`manual`). */}
      <Portal>
        <div
          ref={tip}
          id={id}
          // A toggletip's is no `tooltip`: it may hold a link.
          role={props.kind === "toggletip" ? undefined : "tooltip"}
          popover="manual"
          data-testid="tip"
          // A popover's own inset, margin and border are the browser's. High
          // contrast drops the shadow: a border draws its edge instead.
          class="bg-popover animate-fade-in fixed inset-auto m-0 w-max max-w-[min(17rem,calc(100vw-1rem))] overflow-visible rounded-md border-0 px-2 py-1 text-left text-[13px] leading-4.5 font-normal wrap-anywhere text-slate-900 shadow-md forced-colors:border forced-colors:border-[CanvasText]"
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
            else dispatch({ type: "tab_out" });
          }}
        >
          {props.content}
        </div>
      </Portal>
    </span>
  );
}
