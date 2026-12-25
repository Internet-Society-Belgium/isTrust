import { describe, expect, it } from "vitest";
import { in_view, place_tip } from "./place";

describe("place_tip", () => {
  const view = { width: 400, height: 600 };
  const size = { width: 100, height: 40 };
  const at = (left: number, top: number) => ({
    left,
    right: left + 40,
    top,
    bottom: top + 20,
  });

  it("centres it under what it wraps", () => {
    expect(place_tip(at(180, 100), size, view)).toEqual({ x: 150, y: 126 });
  });

  it("puts it over what it wraps when there is no room below", () => {
    expect(place_tip(at(180, 560), size, view)).toEqual({ x: 150, y: 514 });
  });

  it("keeps it inside the window", () => {
    expect(place_tip(at(0, 100), size, view).x).toBe(8);
    expect(place_tip(at(360, 100), size, view).x).toBe(292);
  });

  it("keeps it inside a popover it fits in, else inside the window", () => {
    const popover = { left: 100, right: 300, top: 0, bottom: 600 };
    expect(place_tip(at(100, 100), size, view, popover).x).toBe(100);
    const narrow = { left: 150, right: 200, top: 0, bottom: 600 };
    expect(place_tip(at(100, 100), size, view, narrow).x).toBe(70);
  });
});

describe("in_view", () => {
  const view = { width: 400, height: 600 };
  const box = (top: number) => ({ left: 10, right: 50, top, bottom: top + 20 });

  it("is in view while some of it is in the window", () => {
    expect(in_view(box(100), view)).toBe(true);
    expect(in_view(box(-10), view)).toBe(true);
    expect(in_view(box(-20), view)).toBe(false);
    expect(in_view(box(600), view)).toBe(false);
  });

  it("is out of view once scrolled out of its popover", () => {
    const popover = { left: 0, right: 200, top: 200, bottom: 400 };
    expect(in_view(box(250), view, popover)).toBe(true);
    expect(in_view(box(150), view, popover)).toBe(false);
    expect(in_view(box(400), view, popover)).toBe(false);
  });
});
