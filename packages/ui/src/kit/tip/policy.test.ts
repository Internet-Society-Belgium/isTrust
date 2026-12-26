import { describe, expect, it } from "vitest";
import {
  AIM_MS,
  HOVER_MS,
  initial,
  LEAVE_MS,
  step,
  TipEvent,
  TipKind,
  TipState,
} from "./policy";

// Runs the events one after the other, a `wait` firing only when asked.
const run = (state: TipState, ...events: TipEvent[]) =>
  events.reduce((at, event) => step(at, event).state, state);

const hovered = (kind: TipKind = "toggletip") =>
  run(
    initial(kind),
    { type: "hover_enter" },
    { type: "timeout", action: "show" },
  );
const keyboard = (kind: TipKind = "toggletip") =>
  run(initial(kind), { type: "focus_in", keyboard: true });
const clicked = (kind: TipKind = "toggletip") =>
  run(initial(kind), { type: "click", selecting: false });

describe("tip policy", () => {
  it("shows after the hover's wait, not before", () => {
    const { state, effects } = step(initial("label"), { type: "hover_enter" });
    expect(state.open).toBe(false);
    expect(effects).toEqual([
      { type: "wait", ms: HOVER_MS, then: { type: "timeout", action: "show" } },
    ]);
    expect(hovered("label").open).toBe(true);
  });

  it("a leave before the hover's wait cancels it", () => {
    const { state, effects } = step(
      run(initial("label"), { type: "hover_enter" }),
      { type: "hover_leave", held: false },
    );
    expect(state.open).toBe(false);
    expect(effects).toContainEqual({ type: "cancel_wait" });
  });

  it("the pointer leaving starts aiming, and hides after the aim's wait", () => {
    const { state, effects } = step(hovered(), {
      type: "hover_leave",
      held: false,
    });
    expect(state.aiming).toBe(true);
    expect(effects).toEqual([
      { type: "track_aim", on: true },
      { type: "wait", ms: AIM_MS, then: { type: "timeout", action: "hide" } },
    ]);
  });

  it("aiming away from the tip hides it at once", () => {
    const aiming = run(hovered(), { type: "hover_leave", held: false });
    const { state, effects } = step(aiming, {
      type: "aim_move",
      toward: false,
    });
    expect(state).toMatchObject({ open: false, aiming: false });
    expect(effects).toContainEqual({ type: "track_aim", on: false });
  });

  it("reaching the tip keeps it, and leaving the tip hides it after a while", () => {
    const aiming = run(hovered(), { type: "hover_leave", held: false });
    const on_tip = step(aiming, { type: "tip_enter" });
    expect(on_tip.state).toMatchObject({ open: true, aiming: false });
    expect(on_tip.effects).toEqual([
      { type: "track_aim", on: false },
      { type: "cancel_wait" },
    ]);
    expect(
      step(on_tip.state, { type: "tip_leave", held: false }).effects,
    ).toEqual([
      { type: "wait", ms: LEAVE_MS, then: { type: "timeout", action: "hide" } },
    ]);
  });

  it("a passing mouse doesn't hide a tip the keyboard opened", () => {
    expect(
      step(keyboard(), { type: "hover_leave", held: true }).effects,
    ).toEqual([]);
    expect(step(keyboard(), { type: "tip_leave", held: true }).effects).toEqual(
      [],
    );
  });

  it("the pointer leaving hides a hovered tip even with the focus on it", () => {
    expect(
      step(hovered(), { type: "hover_leave", held: true }).state.aiming,
    ).toBe(true);
  });

  it("a second click closes a toggletip, unless a hover opened it", () => {
    expect(run(clicked(), { type: "click", selecting: false }).open).toBe(
      false,
    );
    expect(run(keyboard(), { type: "activate_key" }).open).toBe(false);
    expect(run(hovered(), { type: "click", selecting: false }).open).toBe(true);
  });

  it("a second click closes a label too", () => {
    expect(
      run(clicked("label"), { type: "click", selecting: false }).open,
    ).toBe(false);
  });

  it("the pointer leaving keeps a tip a click opened, or a hover then a click", () => {
    for (const state of [
      clicked(),
      run(hovered(), { type: "click", selecting: false }),
    ]) {
      expect(step(state, { type: "hover_leave", held: false }).effects).toEqual(
        [],
      );
      expect(step(state, { type: "tip_leave", held: false }).effects).toEqual(
        [],
      );
    }
  });

  it("a click doesn't open a control, nor does the end of a selection", () => {
    expect(clicked("control").open).toBe(false);
    expect(run(initial("label"), { type: "click", selecting: true }).open).toBe(
      false,
    );
  });

  it("the focus only opens it from the keyboard", () => {
    expect(
      run(initial("label"), { type: "focus_in", keyboard: false }).open,
    ).toBe(false);
  });

  it("the focus leaving hides it, unless it went inside or a press is on the tip", () => {
    expect(run(keyboard(), { type: "focus_out", to_inside: true }).open).toBe(
      true,
    );
    expect(run(keyboard(), { type: "focus_out", to_inside: false }).open).toBe(
      false,
    );
    const pressed = run(keyboard(), { type: "tip_press" });
    expect(run(pressed, { type: "focus_out", to_inside: false }).open).toBe(
      true,
    );
    expect(
      run(pressed, { type: "release" }, { type: "focus_out", to_inside: false })
        .open,
    ).toBe(false);
  });

  it("Escape hides it, and gives the focus back from the tip", () => {
    const { state, effects } = step(keyboard(), {
      type: "escape",
      focus_in_tip: true,
    });
    expect(state.open).toBe(false);
    expect(effects).toContainEqual({ type: "focus_trigger" });
    expect(
      step(keyboard(), { type: "escape", focus_in_tip: false }).effects,
    ).not.toContainEqual({
      type: "focus_trigger",
    });
  });

  it("a press elsewhere and Tab out of the tip hide it", () => {
    expect(run(clicked(), { type: "outside_press" }).open).toBe(false);
    expect(run(keyboard(), { type: "tab_out" }).open).toBe(false);
  });

  it("turned off, it hides and doesn't open", () => {
    const off = run(hovered("control"), { type: "disabled", value: true });
    expect(off.open).toBe(false);
    expect(run(off, { type: "focus_in", keyboard: true }).open).toBe(false);
    expect(
      run(
        initial("control"),
        { type: "disabled", value: true },
        { type: "timeout", action: "show" },
      ).open,
    ).toBe(false);
  });
});
