// When a tip opens and closes: every rule in one place, with no DOM. `Tip`
// turns the page's events into `TipEvent`s and runs the `TipEffect`s back.

// A hover shows the tip after this: the browser's `interest-delay-start`.
export const HOVER_MS = 500;
// Out of the triangle toward the tip, or resting in it, the tip goes after this.
export const AIM_MS = 400;
// The pointer left the tip itself: the browser's `interest-delay-end`.
export const LEAVE_MS = 250;

export type TipKind = "label" | "toggletip" | "control";

export type TipState = {
  kind: TipKind;
  // What it wraps is off (a disabled button): it doesn't open.
  disabled: boolean;
  open: boolean;
  // A hover opened it: the pointer leaving closes it even with the keyboard's
  // focus on it. A click or a tap opened it: the pointer leaving keeps it.
  opened_by: "hover" | "keyboard" | "press" | undefined;
  // A press on the tip is on its way: Safari and Firefox on macOS don't focus
  // a clicked link, so the focus leaves for nowhere before the click lands.
  pressing: boolean;
  // The pointer left what it wraps and may be on its way to the tip.
  aiming: boolean;
};

// The pointer events come from a mouse or a pen only: a finger only taps.
export type TipEvent =
  | { type: "hover_enter" }
  // `held`: the keyboard's focus is on what it wraps or in the tip.
  | { type: "hover_leave"; held: boolean }
  // The pointer moved while aiming: still inside the triangle to the tip?
  | { type: "aim_move"; toward: boolean }
  | { type: "tip_enter" }
  | { type: "tip_leave"; held: boolean }
  | { type: "tip_press" }
  // A press ended, wherever it was released.
  | { type: "release" }
  | { type: "outside_press" }
  // `keyboard`: the focus came from the keyboard (`:focus-visible`); a tap
  // focuses too, and shows on click.
  | { type: "focus_in"; keyboard: boolean }
  // `to_inside`: the focus went to what it wraps or into the tip.
  | { type: "focus_out"; to_inside: boolean }
  // A tap, a click, a screen reader's activation. `selecting`: it ends a text
  // selection in what it wraps, which is no click.
  | { type: "click"; selecting: boolean }
  // Enter or Space on a toggletip's button.
  | { type: "activate_key" }
  // `focus_in_tip`: the focus is in the tip, and goes back to what it wraps.
  | { type: "escape"; focus_in_tip: boolean }
  // Tab past the tip's last link.
  | { type: "tab_out" }
  | { type: "disabled"; value: boolean }
  // A `wait` ran out.
  | { type: "timeout"; action: "show" | "hide" };

export type TipEffect =
  // Replaces any wait still running.
  | { type: "wait"; ms: number; then: TipEvent }
  | { type: "cancel_wait" }
  // Listen to the pointer's moves while it aims at the tip, or stop.
  | { type: "track_aim"; on: boolean }
  | { type: "focus_trigger" };

type Step = { state: TipState; effects: TipEffect[] };

export const initial = (kind: TipKind): TipState => ({
  kind,
  disabled: false,
  open: false,
  opened_by: undefined,
  pressing: false,
  aiming: false,
});

const stop_aiming = (state: TipState, effects: TipEffect[]): TipState => {
  if (!state.aiming) return state;
  effects.push({ type: "track_aim", on: false });
  return { ...state, aiming: false };
};

const show = (state: TipState, by: TipState["opened_by"]): Step => {
  if (state.disabled) return { state, effects: [] };
  return {
    state: { ...state, open: true, opened_by: by },
    effects: [{ type: "cancel_wait" }],
  };
};

const hide = (state: TipState): Step => {
  const effects: TipEffect[] = [{ type: "cancel_wait" }];
  const next = stop_aiming(state, effects);
  return {
    state: { ...next, open: false, opened_by: undefined, pressing: false },
    effects,
  };
};

const hide_in = (state: TipState, ms: number): Step => ({
  state,
  effects: [{ type: "wait", ms, then: { type: "timeout", action: "hide" } }],
});

// A pointer passing by doesn't hide it: a click or a tap opened it, or the
// keyboard did and its focus is still on what it wraps or in the tip.
const stays = (state: TipState, held: boolean) =>
  state.opened_by === "press" || (state.opened_by === "keyboard" && held);

// Opens the tip, or closes one a click, a tap or the keyboard opened. One a
// hover opened stays, now opened by the click.
const toggle = (state: TipState, by: "keyboard" | "press"): Step =>
  state.open && state.opened_by !== "hover" ? hide(state) : show(state, by);

export function step(state: TipState, event: TipEvent): Step {
  switch (event.type) {
    case "hover_enter": {
      // Back from the tip, or a new hover.
      const effects: TipEffect[] = [];
      const next = stop_aiming(state, effects);
      effects.push(
        next.open
          ? { type: "cancel_wait" }
          : {
              type: "wait",
              ms: HOVER_MS,
              then: { type: "timeout", action: "show" },
            },
      );
      return { state: next, effects };
    }
    case "hover_leave":
      // Before its hover's wait was over.
      if (!state.open) return hide(state);
      if (stays(state, event.held)) return { state, effects: [] };
      return {
        state: { ...state, aiming: true },
        effects: [
          { type: "track_aim", on: true },
          ...hide_in(state, AIM_MS).effects,
        ],
      };
    case "aim_move":
      if (!state.aiming) return { state, effects: [] };
      return event.toward ? hide_in(state, AIM_MS) : hide(state);
    case "tip_enter": {
      const effects: TipEffect[] = [];
      const next = stop_aiming(state, effects);
      effects.push({ type: "cancel_wait" });
      return { state: next, effects };
    }
    case "tip_leave":
      return stays(state, event.held)
        ? { state, effects: [] }
        : hide_in(state, LEAVE_MS);
    case "tip_press":
      return { state: { ...state, pressing: true }, effects: [] };
    case "release":
      return { state: { ...state, pressing: false }, effects: [] };
    case "outside_press":
    case "tab_out":
      return hide(state);
    case "focus_in":
      return event.keyboard ? show(state, "keyboard") : { state, effects: [] };
    case "focus_out":
      return !state.pressing && !event.to_inside
        ? hide(state)
        : { state, effects: [] };
    case "click":
      // A control runs instead.
      if (event.selecting || state.kind === "control")
        return { state, effects: [] };
      return toggle(state, "press");
    case "activate_key":
      return toggle(state, "keyboard");
    case "escape": {
      const hidden = hide(state);
      if (event.focus_in_tip) hidden.effects.push({ type: "focus_trigger" });
      return hidden;
    }
    case "disabled": {
      const next = { ...state, disabled: event.value };
      // Turned off while shown: a click on Previous reached the first search.
      return event.value ? hide(next) : { state: next, effects: [] };
    }
    case "timeout":
      return event.action === "show" ? show(state, "hover") : hide(state);
  }
}
