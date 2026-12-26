// The browser's `interest-delay-start`.
export const HOVER_MS = 500;
export const AIM_MS = 400;
// The browser's `interest-delay-end`.
export const LEAVE_MS = 250;

export type TipKind = "label" | "toggletip" | "control";

export type TipState = {
  kind: TipKind;
  disabled: boolean;
  open: boolean;
  opened_by: "hover" | "keyboard" | "press" | undefined;
  aiming: boolean;
};

// A finger only taps: pointer events come from a mouse or a pen.
export type TipEvent =
  | { type: "hover_enter" }
  | { type: "hover_leave"; held: boolean }
  | { type: "aim_move"; toward: boolean }
  | { type: "tip_enter" }
  | { type: "tip_leave"; held: boolean }
  | { type: "outside_press" }
  // A tap focuses too, and shows on click.
  | { type: "focus_in"; keyboard: boolean }
  // Safari and Firefox on macOS don't focus a clicked link: the focus leaves
  // for nowhere before the click lands.
  | { type: "focus_out"; to_inside: boolean; pressing: boolean }
  | { type: "click"; selecting: boolean }
  | { type: "activate_key" }
  | { type: "escape"; focus_in_tip: boolean }
  | { type: "disabled"; value: boolean }
  | { type: "timeout"; action: "show" | "hide" };

export type TipEffect =
  | { type: "wait"; ms: number; then: TipEvent }
  | { type: "cancel_wait" }
  | { type: "track_aim"; on: boolean }
  | { type: "focus_trigger" };

type Step = { state: TipState; effects: TipEffect[] };

export const initial = (kind: TipKind): TipState => ({
  kind,
  disabled: false,
  open: false,
  opened_by: undefined,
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
    state: { ...next, open: false, opened_by: undefined },
    effects,
  };
};

const hide_in = (state: TipState, ms: number): Step => ({
  state,
  effects: [{ type: "wait", ms, then: { type: "timeout", action: "hide" } }],
});

const stays = (state: TipState, held: boolean) =>
  state.opened_by === "press" || (state.opened_by === "keyboard" && held);

const toggle = (state: TipState, by: "keyboard" | "press"): Step =>
  state.open && state.opened_by !== "hover" ? hide(state) : show(state, by);

export function step(state: TipState, event: TipEvent): Step {
  switch (event.type) {
    case "hover_enter": {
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
    case "outside_press":
      return hide(state);
    case "focus_in":
      return event.keyboard ? show(state, "keyboard") : { state, effects: [] };
    case "focus_out":
      return !event.pressing && !event.to_inside
        ? hide(state)
        : { state, effects: [] };
    case "click":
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
      return event.value ? hide(next) : { state: next, effects: [] };
    }
    case "timeout":
      return event.action === "show" ? show(state, "hover") : hide(state);
  }
}
