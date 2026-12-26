// Where a popover goes. Its box, arrow and button are in page coordinates
// (the window's, plus its scroll).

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
  // Under the button when it is in the window's top half, else over it.
  align: "top" | "bottom";
  // The box the popover is centred in, along the side it is on.
  box: Rect;
  // The arrow's top left corner.
  arrow: { x: number; y: number };
};

// `button` is in window coordinates, as `getBoundingClientRect` gives it.
export function place_popover(
  button: Rect,
  window_size: Size,
  scroll: { x: number; y: number },
): PopoverPlace {
  const at = { ...button, x: button.x + scroll.x, y: button.y + scroll.y };
  const align = button.y / window_size.height < 0.5 ? "bottom" : "top";
  const x = Math.min(at.x - ARROW_MARGIN, WINDOW_MARGIN);
  const y = align === "top" ? WINDOW_MARGIN : at.y + at.height;
  const width =
    window_size.width -
    x -
    Math.min(
      window_size.width - (at.x + at.width + ARROW_MARGIN),
      WINDOW_MARGIN,
    );
  const height =
    align === "top" ? at.y - y : window_size.height - WINDOW_MARGIN - y;
  return {
    align,
    box: {
      x,
      y: y + (align === "top" ? 0 : ARROW_GAP),
      width,
      height: height - ARROW_GAP,
    },
    arrow: {
      x: at.x + at.width / 2 - ARROW_WIDTH / 2,
      y: align === "top" ? at.y - ARROW_GAP : at.y + at.height + BUTTON_GAP,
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
