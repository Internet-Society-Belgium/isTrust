import { describe, expect, it } from "vitest";
import {
  AIM_MS,
  HOVER_MS,
  initial,
  LEAVE_MS,
  step,
  TipEvent,
  TipState,
} from "./policy";

const run = (state: TipState, ...events: TipEvent[]) =>
  events.reduce((at, event) => step(at, event).state, state);

const hovered = () =>
  run(initial(), { type: "hover_enter" }, { type: "timeout", action: "show" });
const keyboard = () => run(initial(), { type: "focus_in", keyboard: true });
const clicked = () => run(initial(), { type: "click", selecting: false });

describe("tip policy", () => {
  it("shows after the hover's wait, not before", () => {
    const { state, effects } = step(initial(), { type: "hover_enter" });
    expect(state.open).toBe(false);
    expect(effects).toEqual([
      { type: "wait", ms: HOVER_MS, then: { type: "timeout", action: "show" } },
    ]);
    expect(hovered().open).toBe(true);
  });

  it("a leave before the hover's wait cancels it", () => {
    const { state, effects } = step(run(initial(), { type: "hover_enter" }), {
      type: "hover_leave",
      held: false,
    });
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

  it("a click shows a tip and never hides it", () => {
    expect(run(clicked(), { type: "click", selecting: false }).open).toBe(true);
  });

  it("a click leaves a tip a hover opened to the pointer", () => {
    const state = run(hovered(), { type: "click", selecting: false });
    expect(state.opened_by).toBe("hover");
    expect(step(state, { type: "hover_leave", held: false }).state.aiming).toBe(
      true,
    );
  });

  it("the pointer leaving keeps a tip a click opened", () => {
    const state = clicked();
    expect(step(state, { type: "hover_leave", held: false }).effects).toEqual(
      [],
    );
    expect(step(state, { type: "tip_leave", held: false }).effects).toEqual([]);
  });

  it("the end of a selection is no click", () => {
    expect(run(initial(), { type: "click", selecting: true }).open).toBe(false);
  });

  it("the focus only opens it from the keyboard", () => {
    expect(run(initial(), { type: "focus_in", keyboard: false }).open).toBe(
      false,
    );
  });

  it("the focus leaving hides it, unless it went inside or a press is on the tip", () => {
    const out = (to_inside: boolean, pressing: boolean) =>
      run(keyboard(), { type: "focus_out", to_inside, pressing }).open;
    expect(out(true, false)).toBe(true);
    expect(out(false, false)).toBe(false);
    expect(out(false, true)).toBe(true);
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

  it("a press elsewhere hides it", () => {
    expect(run(clicked(), { type: "outside_press" }).open).toBe(false);
  });

  it("turned off, it hides and doesn't open", () => {
    const off = run(hovered(), { type: "disabled", value: true });
    expect(off.open).toBe(false);
    expect(run(off, { type: "focus_in", keyboard: true }).open).toBe(false);
    expect(
      run(
        initial(),
        { type: "disabled", value: true },
        { type: "timeout", action: "show" },
      ).open,
    ).toBe(false);
  });
});
