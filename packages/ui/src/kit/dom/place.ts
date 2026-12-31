export type Box = { top: number; bottom: number; left: number; right: number };
type Size = { width: number; height: number };

export type PlaceOptions = {
  margin: number;
  gap: number;
  centre?: "trigger" | "window";
  within?: Box;
  arrow?: { width: number; inset: number };
};

export type Place = {
  x: number;
  y: number;
  below: boolean;
  height: number;
  arrow: number;
};

const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(value, high));

// Narrower than the view less its margins, so `place` always fits the box.
export const max_width = (rem: number, margin: number) =>
  `min(${String(rem)}rem, calc(100vw - ${String(2 * margin)}px))`;

export function place(
  trigger: Box,
  size: Size,
  view: Size,
  options: PlaceOptions,
): Place {
  const { margin, gap, within, arrow } = options;
  const [left, right] =
    within !== undefined && within.right - within.left >= size.width
      ? [within.left, within.right]
      : [margin, view.width - margin];
  const middle = (trigger.left + trigger.right) / 2;
  const centre = options.centre === "window" ? view.width / 2 : middle;
  let x = clamp(centre - size.width / 2, left, right - size.width);
  const arrow_x = middle - (arrow?.width ?? 0) / 2;
  if (arrow !== undefined)
    x = clamp(
      x,
      arrow_x + arrow.width + arrow.inset - size.width,
      arrow_x - arrow.inset,
    );

  const room_below = view.height - trigger.bottom - gap - margin;
  const room_above = trigger.top - gap - margin;
  const below = size.height <= room_below || room_below >= room_above;
  const height = Math.min(
    size.height,
    Math.max(0, below ? room_below : room_above),
  );
  const y = below ? trigger.bottom + gap : trigger.top - gap - height;
  return {
    x,
    y: clamp(y, margin, view.height - margin - height),
    below,
    height,
    arrow: arrow_x,
  };
}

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
