import { describe, expect, it } from "vitest";
import { fade_of } from "./edges";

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
