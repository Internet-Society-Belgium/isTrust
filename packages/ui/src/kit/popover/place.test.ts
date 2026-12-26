import { describe, expect, it } from "vitest";
import { place_popover, shift_popover } from "./place";

const view = { width: 400, height: 600 };
// A popover this tall fits under a button in the top half, not the bottom.
const tall = 200;
const button = (x: number, y: number) => ({ x, y, width: 24, height: 24 });

describe("place_popover", () => {
  it("goes under a button when it fits there", () => {
    expect(place_popover(button(188, 100), view, tall)).toEqual({
      align: "bottom",
      box: { x: 20, y: 133, width: 360, height: 447 },
      arrow: { x: 192, y: 125 },
    });
  });

  it("goes over a button when it fits only there", () => {
    expect(place_popover(button(188, 400), view, tall)).toEqual({
      align: "top",
      box: { x: 20, y: 20, width: 360, height: 371 },
      arrow: { x: 192, y: 391 },
    });
  });

  it("goes under a low button when a short popover fits there", () => {
    expect(place_popover(button(188, 400), view, 100).align).toBe("bottom");
  });

  it("takes the roomier side when it fits on neither", () => {
    expect(place_popover(button(188, 250), view, 600).align).toBe("bottom");
    expect(place_popover(button(188, 350), view, 600).align).toBe("top");
  });
});

describe("shift_popover", () => {
  it("leaves a popover the arrow is over", () => {
    const place = place_popover(button(188, 100), view, tall);
    expect(shift_popover(place, 200)).toBe(0);
  });

  it("moves a popover toward an arrow past its left side", () => {
    const place = place_popover(button(30, 100), view, tall);
    // Centred in 20..380, 200 wide: 100..300. The arrow is at 34..50.
    expect(shift_popover(place, 200)).toBe(34 - 100 - 10);
  });

  it("moves a popover toward an arrow past its right side", () => {
    const place = place_popover(button(346, 100), view, tall);
    // The arrow is at 350..366, the popover at 100..300.
    expect(shift_popover(place, 200)).toBe(366 - 300 + 10);
  });
});
