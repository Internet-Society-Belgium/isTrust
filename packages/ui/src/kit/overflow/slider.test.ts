import { describe, expect, it } from "vitest";
import {
  page_toward,
  scroll_by_drag,
  scroll_to_point,
  THUMB_MIN,
  thumb_of,
} from "./slider";

// A line of 200px in view out of 800px: 600px to scroll.
const width = 200;
const full = 800;

describe("thumb_of", () => {
  it("is as wide as the share in view, at the share scrolled", () => {
    expect(thumb_of(width, full, 0)).toEqual({ width: 50, left: 0 });
    expect(thumb_of(width, full, 600)).toEqual({ width: 50, left: 150 });
    expect(thumb_of(width, full, 300)).toEqual({ width: 50, left: 75 });
  });

  it("is never narrower than the minimum", () => {
    expect(thumb_of(width, 100_000, 0).width).toBe(THUMB_MIN);
  });

  it("stays at the start when nothing is clipped", () => {
    expect(thumb_of(width, width, 0).left).toBe(0);
  });
});

describe("scroll_by_drag", () => {
  it("scrolls the line as far as the thumb moves along its track", () => {
    // The thumb's 150px of travel cover the 600px to scroll.
    expect(scroll_by_drag(width, full, 0, 75, 50)).toBe(300);
    expect(scroll_by_drag(width, full, 300, -30, 50)).toBe(180);
  });
});

describe("scroll_to_point", () => {
  it("puts the thumb's middle under the point", () => {
    expect(scroll_to_point(width, full, 100, 50)).toBe(300);
    expect(scroll_to_point(width, full, 25, 50)).toBe(0);
  });
});

describe("page_toward", () => {
  const thumb = { left: 50, width: 50 };

  it("pages toward the point by 87.5% of the width", () => {
    expect(page_toward(width, 180, thumb)).toBe(175);
    expect(page_toward(width, 10, thumb)).toBe(-175);
  });

  it("stops once the thumb is under the point", () => {
    expect(page_toward(width, 70, thumb)).toBe(0);
  });
});
