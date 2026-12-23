import { describe, expect, it } from "vitest";
import { in_triangle } from "./triangle";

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
