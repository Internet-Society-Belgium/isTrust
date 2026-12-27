/* global clearTimeout */
import { createOverlay, pressing_in } from "@/kit/dom/overlay";
import { max_width } from "@/kit/dom/place";
import {
  createEffect,
  createSignal,
  createUniqueId,
  JSX,
  onCleanup,
  onMount,
} from "solid-js";
import { initial, step, TipEffect, TipEvent } from "./policy";
import { on_the_way_to } from "./triangle";

const MARGIN = 8;
const GAP = 6;

export function Tip(props: {
  content: JSX.Element;
  disabled?: boolean;
  class?: string;
  // An icon's tip only: a word is always a Tab stop.
  focusable?: boolean;
  children: JSX.Element;
}) {
  let state = initial();
  const [open, setOpen] = createSignal<boolean>(false);
  const id = createUniqueId();

  let trigger!: HTMLSpanElement;
  let tip!: HTMLSpanElement;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let left_at = { x: 0, y: 0 };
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
        moving_focus = true;
        trigger.focus();
        moving_focus = false;
        return;
    }
  };

  const on_the_way = (event: PointerEvent) => {
    dispatch({
      type: "aim_move",
      toward: on_the_way_to(event, left_at, tip.getBoundingClientRect()),
    });
  };

  const held = () =>
    trigger.matches(":focus-visible") ||
    tip.querySelector(":focus-visible") !== null;

  createOverlay(open, {
    trigger: () => trigger,
    box: () => tip,
    placement: { margin: MARGIN, gap: GAP },
    size: () => ({ width: tip.offsetWidth, height: tip.offsetHeight }),
    hide_out_of_view: true,
    tip: true,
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

  const on_focus_out = (event: FocusEvent) => {
    const to = event.relatedTarget;
    dispatch({
      type: "focus_out",
      to_inside:
        to instanceof Node && (trigger.contains(to) || tip.contains(to)),
      pressing: pressing_in(tip),
    });
  };

  const on_focus_in = (event: FocusEvent) => {
    if (moving_focus) return;
    dispatch({
      type: "focus_in",
      keyboard: (event.target as Element).matches(":focus-visible"),
    });
  };

  const on_click = () => {
    const selection = window.getSelection();
    dispatch({
      type: "click",
      selecting:
        selection?.isCollapsed === false &&
        trigger.contains(selection.anchorNode),
    });
  };

  createEffect(() => {
    dispatch({ type: "disabled", value: props.disabled === true });
  });

  // Once mounted: the page renders on the server first.
  onMount(() => {
    onCleanup(() => {
      clearTimeout(timer);
      document.removeEventListener("pointermove", on_the_way);
    });
    // A control names itself, and its click runs it.
    if (trigger.querySelector("a, button") !== null) {
      tip.setAttribute("role", "tooltip");
      return;
    }
    // iOS Safari sends a tap's click only to an element that listens.
    trigger.addEventListener("click", on_click);
    if (trigger.textContent.trim() !== "") {
      // A word's tip may hold a link: it is no `tooltip`.
      trigger.tabIndex = 0;
      trigger.setAttribute("aria-describedby", id);
      return;
    }
    // The tip names an icon.
    tip.setAttribute("role", "tooltip");
    trigger.setAttribute("role", "img");
    trigger.setAttribute("aria-labelledby", id);
    if (props.focusable === true) trigger.tabIndex = 0;
  });

  // `span`s: a tip may sit in a sentence, even inside a `p`.
  return (
    <>
      <span
        ref={trigger}
        data-testid="tip-trigger"
        class={props.class}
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
      >
        {props.children}
      </span>
      {/* Always in the page, for screen readers; beside the trigger, so no link sits in a button. */}
      <span
        ref={tip}
        id={id}
        popover="manual"
        data-testid="tip"
        style={{ "max-width": max_width(17, MARGIN) }}
        class="fixed inset-auto m-0 w-max animate-fade-in cursor-auto overflow-visible rounded-md border-0 bg-popover px-2 py-1 text-left text-xs/4.5 font-normal tracking-normal wrap-anywhere whitespace-normal text-foreground normal-case not-italic shadow-md edge-forced"
        onPointerEnter={() => {
          dispatch({ type: "tip_enter" });
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch")
            dispatch({ type: "tip_leave", held: held() });
        }}
        onFocusIn={on_focus_in}
        onFocusOut={on_focus_out}
      >
        {props.content}
      </span>
    </>
  );
}
