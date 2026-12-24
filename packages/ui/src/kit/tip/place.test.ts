import { describe, expect, it } from "vitest";
import { place_tip } from "./place";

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
