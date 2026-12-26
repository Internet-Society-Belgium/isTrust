/* global clearTimeout */
import { createOverlay, pressing_in } from "@/kit/dom/overlay";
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

export function Tip(
  props: {
    content: JSX.Element;
    disabled?: boolean;
    class?: string;
    children: JSX.Element;
  } &
    // label: an icon's name. toggletip: a button that shows what something means.
    // control: names a button or link; a tap runs it.
    (
      | {
          kind: "label";
          focusable?: boolean;
        }
      | { kind: "toggletip" | "control" }
    ),
) {
  // No tip changes its kind.
  // eslint-disable-next-line solid/reactivity
  let state = initial(props.kind);
  const [open, setOpen] = createSignal<boolean>(false);
  const id = createUniqueId();

  let trigger!: HTMLSpanElement;
  let tip!: HTMLDivElement;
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
  // iOS Safari sends a tap's click only to an element that listens.
  onMount(() => {
    if (props.kind !== "control") trigger.addEventListener("click", on_click);
  });

  createEffect(() => {
    dispatch({ type: "disabled", value: props.disabled === true });
  });

  onMount(() => {
    onCleanup(() => {
      clearTimeout(timer);
      document.removeEventListener("pointermove", on_the_way);
    });
  });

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

  // `span`s: a tip may sit in a sentence, even inside a `p`.
  return (
    <>
      <span
        ref={trigger}
        data-testid="tip-trigger"
        class={props.class}
        {...roles()}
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
          if (event.target !== trigger) return;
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
        // A toggletip may hold a link: it is no `tooltip`.
        role={props.kind === "toggletip" ? undefined : "tooltip"}
        popover="manual"
        data-testid="tip"
        class="bg-popover animate-fade-in fixed inset-auto m-0 w-max max-w-[min(17rem,calc(100vw-1rem))] cursor-auto overflow-visible rounded-md border-0 px-2 py-1 text-left text-[13px] leading-4.5 font-normal tracking-normal wrap-anywhere whitespace-normal text-slate-900 normal-case not-italic shadow-md forced-colors:border forced-colors:border-[CanvasText]"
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
