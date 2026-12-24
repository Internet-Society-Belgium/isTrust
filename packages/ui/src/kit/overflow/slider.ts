// The scrollbar maths of a clipped line's slider. `width` is the line's
// visible width, `scroll_width` its full width, and `track` the slider's
// width (the same as the line's).

// A thumb is never narrower than this, so it stays easy to grab.
export const THUMB_MIN = 24;
// A click on the track pages by this share of the width, as a browser's
// scrollbar does.
export const PAGE = 0.875;

const max = (width: number, scroll_width: number) =>
  Math.max(0, scroll_width - width);

// The thumb: as wide as the share of the line in view, at the share scrolled.
export function thumb_of(
  width: number,
  scroll_width: number,
  scroll_left: number,
): { left: number; width: number } {
  const thumb = Math.max(THUMB_MIN, (width * width) / scroll_width);
  const m = max(width, scroll_width);
  return {
    width: thumb,
    left: m > 0 ? (scroll_left / m) * (width - thumb) : 0,
  };
}

// Where the line scrolls when the thumb moves by `dx` from where it was
// grabbed, at `scroll_left`.
export function scroll_by_drag(
  width: number,
  scroll_width: number,
  scroll_left: number,
  dx: number,
  thumb: number,
): number {
  return scroll_left + (dx * max(width, scroll_width)) / (width - thumb);
}

// Where the line scrolls to put the thumb's middle at `x` on the track.
export function scroll_to_point(
  width: number,
  scroll_width: number,
  x: number,
  thumb: number,
): number {
  return ((x - thumb / 2) / (width - thumb)) * max(width, scroll_width);
}

// How far a page toward `x` on the track scrolls: none once the thumb is
// under it.
export function page_toward(
  width: number,
  x: number,
  thumb: { left: number; width: number },
): number {
  if (x >= thumb.left && x <= thumb.left + thumb.width) return 0;
  return (x < thumb.left ? -1 : 1) * width * PAGE;
}
