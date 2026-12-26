import { describe, expect, it } from "vitest";
import {
  fade_of,
  scroll_at,
  THUMB_MIN,
  thumb_of,
  wheel_dx,
  wheel_dy,
  wheel_unit,
} from "./thumb";

// A line of 200px in view out of 800px: 600px to scroll, the thumb 50px wide
// with 150px to travel.
const width = 200;
const full = 800;

describe("thumb_of", () => {
  it("is as wide as the share in view, at the share scrolled", () => {
    expect(thumb_of(width, full, 0)).toEqual({ width: 50, left: 0 });
    expect(thumb_of(width, full, 300)).toEqual({ width: 50, left: 75 });
    expect(thumb_of(width, full, 600)).toEqual({ width: 50, left: 150 });
  });

  it("is never narrower than the minimum", () => {
    expect(thumb_of(width, 100_000, 0).width).toBe(THUMB_MIN);
  });

  it("is none when nothing is clipped or drawn", () => {
    expect(thumb_of(width, width, 0)).toEqual({ width: 0, left: 0 });
    expect(thumb_of(0, 0, 0)).toEqual({ width: 0, left: 0 });
  });
});

describe("scroll_at", () => {
  it("scrolls as far as the thumb is along its travel", () => {
    expect(scroll_at(width, full, 75)).toBe(300);
    expect(scroll_at(width, full, 150)).toBe(600);
  });

  it("stays between the start and the end", () => {
    expect(scroll_at(width, full, -40)).toBe(0);
    expect(scroll_at(width, full, 400)).toBe(600);
  });

  it("is the start when nothing is clipped or drawn", () => {
    expect(scroll_at(width, width, 50)).toBe(0);
    expect(scroll_at(0, 0, 50)).toBe(0);
  });
});

describe("wheel_dx", () => {
  it("scrolls the line with a sideways wheel", () => {
    expect(wheel_dx(40, 0, false)).toBe(40);
    expect(wheel_dx(-40, 3, false)).toBe(-40);
  });

  it("leaves a vertical wheel to the page, even with some jitter", () => {
    expect(wheel_dx(0, 40, false)).toBe(0);
    expect(wheel_dx(3, 40, false)).toBe(0);
  });

  it("scrolls the line with Shift and the wheel", () => {
    expect(wheel_dx(0, 40, true)).toBe(40);
  });
});

describe("wheel_dy", () => {
  it("scrolls the box down with a vertical wheel, even with some jitter", () => {
    expect(wheel_dy(0, 40)).toBe(40);
    expect(wheel_dy(3, -40)).toBe(-40);
  });

  it("leaves a sideways wheel to the page", () => {
    expect(wheel_dy(40, 3)).toBe(0);
  });
});

describe("wheel_unit", () => {
  it("counts pixels, lines (Firefox) or pages", () => {
    expect(wheel_unit(0, width)).toBe(1);
    expect(wheel_unit(1, width)).toBe(40);
    expect(wheel_unit(2, width)).toBe(width);
  });
});

describe("fade_of", () => {
  it("shows no fade where nothing is clipped", () => {
    expect(fade_of(0, 0, 16)).toEqual({ start: 0, end: 0 });
    expect(fade_of(0, 1, 16)).toEqual({ start: 0, end: 0 });
  });

  it("fades only the end at the start, only the start at the end", () => {
    expect(fade_of(0, 100, 16)).toEqual({ start: 0, end: 1 });
    expect(fade_of(100, 100, 16)).toEqual({ start: 1, end: 0 });
  });

  it("grows over the first pixels scrolled, and goes over the last", () => {
    expect(fade_of(8, 100, 16)).toEqual({ start: 0.5, end: 1 });
    expect(fade_of(96, 100, 16)).toEqual({ start: 1, end: 0.25 });
  });
});
