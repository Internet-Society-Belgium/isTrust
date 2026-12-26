// Where a popover goes, in window coordinates: it is drawn in the top layer.

type Rect = { x: number; y: number; width: number; height: number };
type Size = { width: number; height: number };

// From the window's edges.
const WINDOW_MARGIN = 20;
// From the arrow to the popover's side.
const ARROW_MARGIN = 10;
export const ARROW_WIDTH = 16;
// A pixel between the arrow and the button.
const BUTTON_GAP = 1;
// The arrow's height, and that pixel.
const ARROW_GAP = 8 + BUTTON_GAP;

export type PopoverPlace = {
  // Under the button when it fits there or there is more room there, else
  // over it.
  align: "top" | "bottom";
  // The box the popover is centred in, along the side it is on.
  box: Rect;
  // The arrow's top left corner.
  arrow: { x: number; y: number };
};

// `button` as `getBoundingClientRect` gives it; `height`, the popover's.
export function place_popover(
  button: Rect,
  window_size: Size,
  height: number,
): PopoverPlace {
  const room_below = window_size.height - (button.y + button.height);
  const align =
    room_below >= ARROW_GAP + height + WINDOW_MARGIN || room_below >= button.y
      ? "bottom"
      : "top";
  const x = Math.min(button.x - ARROW_MARGIN, WINDOW_MARGIN);
  const y = align === "top" ? WINDOW_MARGIN : button.y + button.height;
  const width =
    window_size.width -
    x -
    Math.min(
      window_size.width - (button.x + button.width + ARROW_MARGIN),
      WINDOW_MARGIN,
    );
  const box_height =
    align === "top" ? button.y - y : window_size.height - WINDOW_MARGIN - y;
  return {
    align,
    box: {
      x,
      y: y + (align === "top" ? 0 : ARROW_GAP),
      width,
      height: box_height - ARROW_GAP,
    },
    arrow: {
      x: button.x + button.width / 2 - ARROW_WIDTH / 2,
      y:
        align === "top"
          ? button.y - ARROW_GAP
          : button.y + button.height + BUTTON_GAP,
    },
  };
}

// How far the popover moves sideways so the arrow stays over it: centred in
// `box`, it is `width` wide.
export function shift_popover(place: PopoverPlace, width: number): number {
  const left = place.box.x + (place.box.width - width) / 2;
  const past_left = place.arrow.x - left;
  const past_right = place.arrow.x + ARROW_WIDTH - (left + width);
  if (past_left < 0) return past_left - ARROW_MARGIN;
  if (past_right > 0) return past_right + ARROW_MARGIN;
  return 0;
}
