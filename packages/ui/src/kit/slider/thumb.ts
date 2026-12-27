// One pixel of slack: scrolling can stop a fraction short of the end.
export const scrolls = (max: number) => max > 1;

export const THUMB_MIN = 24;

export function thumb_of(
  size: number,
  full: number,
  position: number,
): { start: number; length: number } {
  const max = full - size;
  if (size <= 0 || max <= 0) return { start: 0, length: 0 };
  const length = Math.min(size, Math.max(THUMB_MIN, (size * size) / full));
  const travel = size - length;
  return { length, start: travel > 0 ? (position / max) * travel : 0 };
}

// A mostly vertical wheel, even with sideways jitter, scrolls the page.
export function wheel_dx(dx: number, dy: number, shift: boolean): number {
  if (Math.abs(dx) > Math.abs(dy)) return dx;
  return shift ? dy : 0;
}

export function wheel_dy(dx: number, dy: number): number {
  return Math.abs(dy) >= Math.abs(dx) ? dy : 0;
}

export function scroll_at(size: number, full: number, start: number): number {
  const max = full - size;
  const travel = size - thumb_of(size, full, 0).length;
  if (max <= 0 || travel <= 0) return 0;
  return Math.min(max, Math.max(0, (start / travel) * max));
}

// Chrome's line step, used in every browser.
export const LINE_PX = 40;

// `WheelEvent.deltaMode`: Node, where the tests run, has no `WheelEvent`.
const DOM_DELTA_LINE = 1;
const DOM_DELTA_PAGE = 2;

export function wheel_unit(mode: number, page: number): number {
  if (mode === DOM_DELTA_LINE) return LINE_PX;
  if (mode === DOM_DELTA_PAGE) return page;
  return 1;
}

export function fade_of(
  position: number,
  max: number,
  reach: number,
): { start: number; end: number } {
  if (!scrolls(max) || reach <= 0) return { start: 0, end: 0 };
  const strength = (scrolled: number) =>
    Math.min(1, Math.max(0, scrolled / reach));
  return { start: strength(position), end: strength(max - position) };
}
