// The maths of a slider, along its axis: for a slider under a line, `width`
// is the line's visible width (the slider is as wide), `scroll_width` its full
// width, and `left` where the thumb starts. Beside a box that scrolls down,
// they are its heights and the thumb's top.

// It scrolls `max` pixels: enough to scroll. One pixel of slack: scrolling can
// stop a fraction short of the end.
export const scrolls = (max: number) => max > 1;

// A thumb is never narrower than this, so it stays easy to grab.
export const THUMB_MIN = 24;

// The thumb: as wide as the share of the line in view, at the share scrolled.
// Nothing clipped (or nothing drawn yet): no thumb.
export function thumb_of(
  width: number,
  scroll_width: number,
  scroll_left: number,
): { left: number; width: number } {
  const max = scroll_width - width;
  if (width <= 0 || max <= 0) return { left: 0, width: 0 };
  const thumb = Math.min(
    width,
    Math.max(THUMB_MIN, (width * width) / scroll_width),
  );
  const travel = width - thumb;
  return { width: thumb, left: travel > 0 ? (scroll_left / max) * travel : 0 };
}

// How far a wheel over the slider scrolls the line: a mostly sideways one (a
// trackpad's swipe), or Shift and the wheel. A mostly vertical one, even with
// some sideways jitter, is the page's.
export function wheel_dx(dx: number, dy: number, shift: boolean): number {
  if (Math.abs(dx) > Math.abs(dy)) return dx;
  return shift ? dy : 0;
}

// How far a wheel over a slider beside a box scrolls it down: a mostly
// vertical one. A mostly sideways one is the page's.
export function wheel_dy(dx: number, dy: number): number {
  return Math.abs(dy) >= Math.abs(dx) ? dy : 0;
}

// Where the line scrolls to put the thumb's left edge at `left`, kept between
// the start and the end.
export function scroll_at(
  width: number,
  scroll_width: number,
  left: number,
): number {
  const max = scroll_width - width;
  const travel = width - thumb_of(width, scroll_width, 0).width;
  if (max <= 0 || travel <= 0) return 0;
  return Math.min(max, Math.max(0, (left / travel) * max));
}

// Chrome's step for a line of a wheel or an arrow key, used in every browser.
export const LINE_PX = 40;

// Pixels in one unit of a wheel's delta: Firefox counts in lines, some mice
// in pages (`WheelEvent.deltaMode`).
export function wheel_unit(mode: number, page: number): number {
  if (mode === 1) return LINE_PX;
  if (mode === 2) return page;
  return 1;
}

// How strong a scrolled box's fade is on either side, from 0 to 1: it grows
// over the first `reach` pixels scrolled, and goes over the last `reach`.
// `position` is how far it is scrolled, `max` how far it can be.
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
