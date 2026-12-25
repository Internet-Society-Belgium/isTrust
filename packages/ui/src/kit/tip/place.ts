export type Box = { top: number; bottom: number; left: number; right: number };
type Size = { width: number; height: number };

// From the window's edges.
const MARGIN = 8;
// Between the tip and what it wraps.
const GAP = 6;

// Where a tip of `size` goes, in window coordinates: centred under `trigger`,
// or over it when it doesn't fit below and there is more room above; never
// past the window's edges, nor a popover's sides when it fits between them.
export function place_tip(
  trigger: Box,
  size: Size,
  view: Size,
  popover?: Box,
): { x: number; y: number } {
  const [left, right] =
    popover !== undefined && popover.right - popover.left >= size.width
      ? [popover.left, popover.right]
      : [MARGIN, view.width - MARGIN];
  const below =
    trigger.bottom + GAP + size.height + MARGIN <= view.height ||
    view.height - trigger.bottom >= trigger.top;
  const centre = (trigger.left + trigger.right) / 2;
  return {
    x: Math.max(left, Math.min(centre - size.width / 2, right - size.width)),
    y: Math.max(
      MARGIN,
      Math.min(
        below ? trigger.bottom + GAP : trigger.top - GAP - size.height,
        view.height - size.height - MARGIN,
      ),
    ),
  };
}

// Some of `trigger` is in the window, and in the popover it sits in (which
// scrolls its own content). Out of them, its tip has nothing to point at.
export function in_view(trigger: Box, view: Size, popover?: Box): boolean {
  const area = popover ?? {
    top: 0,
    bottom: view.height,
    left: 0,
    right: view.width,
  };
  return (
    trigger.bottom > Math.max(0, area.top) &&
    trigger.top < Math.min(view.height, area.bottom) &&
    trigger.right > Math.max(0, area.left) &&
    trigger.left < Math.min(view.width, area.right)
  );
}
