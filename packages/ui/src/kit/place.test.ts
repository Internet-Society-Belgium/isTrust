import { describe, expect, it } from "vitest";
import { in_view, place } from "./place";

const view = { width: 400, height: 600 };

describe("place, a tip", () => {
  const tip = { margin: 8, gap: 6 };
  const size = { width: 100, height: 40 };
  const at = (left: number, top: number) => ({
    left,
    right: left + 40,
    top,
    bottom: top + 20,
  });
  const xy = (box: ReturnType<typeof at>, options = {}) => {
    const { x, y } = place(box, size, view, { ...tip, ...options });
    return { x, y };
  };

  it("centres it under what it wraps", () => {
    expect(xy(at(180, 100))).toEqual({ x: 150, y: 126 });
  });

  it("puts it over what it wraps when there is no room below", () => {
    expect(xy(at(180, 560))).toEqual({ x: 150, y: 514 });
  });

  it("keeps it inside the window", () => {
    expect(xy(at(0, 100)).x).toBe(8);
    expect(xy(at(360, 100)).x).toBe(292);
  });

  it("keeps it inside a popover it fits in, else inside the window", () => {
    const within = { left: 100, right: 300, top: 0, bottom: 600 };
    expect(xy(at(100, 100), { within }).x).toBe(100);
    const narrow = { left: 150, right: 200, top: 0, bottom: 600 };
    expect(xy(at(100, 100), { within: narrow }).x).toBe(70);
  });
});

describe("place, a popover", () => {
  const popover = {
    margin: 20,
    gap: 9,
    centre: "window" as const,
    arrow: { width: 16, inset: 10 },
  };
  // A popover this tall fits under a button in the top half, not the bottom.
  const size = (height = 200) => ({ width: 200, height });
  const button = (x: number, y: number) => ({
    left: x,
    right: x + 24,
    top: y,
    bottom: y + 24,
  });

  it("goes under a button when it fits there, centred in the window", () => {
    expect(place(button(188, 100), size(), view, popover)).toEqual({
      x: 100,
      y: 133,
      below: true,
      height: 200,
      arrow: 192,
    });
  });

  it("goes over a button when it fits only there", () => {
    const at = place(button(188, 400), size(), view, popover);
    expect(at.below).toBe(false);
    expect(at.y + at.height).toBe(391);
  });

  it("goes under a low button when a short popover fits there", () => {
    expect(place(button(188, 400), size(100), view, popover).below).toBe(true);
  });

  it("takes the roomier side when it fits on neither, as tall as it", () => {
    const low = place(button(188, 250), size(600), view, popover);
    expect([low.below, low.height]).toEqual([true, 297]);
    const high = place(button(188, 350), size(600), view, popover);
    expect([high.below, high.height, high.y]).toEqual([false, 321, 20]);
  });

  it("moves toward an arrow past either side, to keep it inside", () => {
    // The arrow at 34..50: 10px in from the popover's left side.
    expect(place(button(30, 100), size(), view, popover).x).toBe(24);
    // The arrow at 350..366: 10px in from its right side.
    expect(place(button(346, 100), size(), view, popover).x).toBe(176);
  });
});

describe("in_view", () => {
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
