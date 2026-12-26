// How strong a scrolled box's fade is on either side, from 0 to 1: it grows
// over the first `reach` pixels scrolled, and goes over the last `reach`.
// `position` is how far it is scrolled, `max` how far it can be.
export function fade_of(
  position: number,
  max: number,
  reach: number,
): { start: number; end: number } {
  // One pixel of slack: scrolling can stop a fraction short of the end.
  if (max <= 1 || reach <= 0) return { start: 0, end: 0 };
  const strength = (scrolled: number) =>
    Math.min(1, Math.max(0, scrolled / reach));
  return { start: strength(position), end: strength(max - position) };
}
