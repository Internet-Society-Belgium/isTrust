import { describe, expect, it } from "vitest";
import { in_triangle, on_the_way_to } from "./triangle";

describe("in_triangle", () => {
  // Left the word at (50, 0); the tip's top edge runs from (0, 10) to (100, 10).
  const a = { x: 50, y: 0 };
  const b = { x: 0, y: 10 };
  const c = { x: 100, y: 10 };

  it("keeps a pointer on its way to the tip", () => {
    expect(in_triangle({ x: 50, y: 5 }, a, b, c)).toBe(true);
    expect(in_triangle({ x: 80, y: 8 }, a, b, c)).toBe(true);
  });

  it("counts the edges in", () => {
    expect(in_triangle({ x: 0, y: 10 }, a, b, c)).toBe(true);
  });

  it("lets a pointer going elsewhere go", () => {
    expect(in_triangle({ x: 90, y: 2 }, a, b, c)).toBe(false);
    expect(in_triangle({ x: 50, y: -1 }, a, b, c)).toBe(false);
    expect(in_triangle({ x: 50, y: 11 }, a, b, c)).toBe(false);
  });
});

describe("on_the_way_to", () => {
  const box = { left: 0, right: 100, top: 10, bottom: 30 };

  it("aims at the top edge of a tip below where it left", () => {
    expect(on_the_way_to({ x: 50, y: 5 }, { x: 50, y: 0 }, box)).toBe(true);
    expect(on_the_way_to({ x: 90, y: 2 }, { x: 50, y: 0 }, box)).toBe(false);
  });

  it("aims at the bottom edge of a tip above where it left", () => {
    expect(on_the_way_to({ x: 50, y: 35 }, { x: 50, y: 40 }, box)).toBe(true);
    expect(on_the_way_to({ x: 90, y: 38 }, { x: 50, y: 40 }, box)).toBe(false);
  });
});
