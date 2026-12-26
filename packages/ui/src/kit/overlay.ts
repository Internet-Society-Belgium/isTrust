/* global document */
// Overlays (`CONTEXT.md`): what Escape or a press elsewhere closes, a popover
// or a tip. They nest: a tip in a popover is its child.

// A popover, whose sides a tip in it keeps within.
export const DIALOG = '[role="dialog"]';

export type OverlayOptions = {
  // Where it opened from (what a tip wraps, a popover's button): an overlay
  // open before it that contains it is its parent.
  anchor: unknown;
  // Its own nodes, its anchor included. A child's are not.
  // eslint-disable-next-line no-unused-vars
  contains(node: unknown): boolean;
  // eslint-disable-next-line no-unused-vars
  close(reason: "escape" | "outside"): void;
  // Escape is its own now. A tip scrolled out of view lets it through.
  escapable?(): boolean;
  // A tip: opening it closes any other tip but its parents.
  tip?: boolean;
};

export type OverlayHandle = {
  // In it, or in an overlay nested in it.
  // eslint-disable-next-line no-unused-vars
  holds(node: unknown): boolean;
  // It closed: Escape and presses no longer reach it.
  remove(): void;
};

// The open overlays of one page, without the page: `open_overlay` wires one
// to the document.
export function create_overlays() {
  // In the order they opened: a parent comes before its children.
  const open: OverlayOptions[] = [];

  // The last overlay open before it that contains its anchor.
  const parent = (overlay: OverlayOptions) =>
    open
      .slice(0, open.indexOf(overlay))
      .findLast((other) => other.contains(overlay.anchor));

  const ancestors = (overlay: OverlayOptions) => {
    const all: OverlayOptions[] = [];
    for (let up = parent(overlay); up !== undefined; up = parent(up))
      all.push(up);
    return all;
  };

  const holds = (overlay: OverlayOptions, node: unknown) =>
    open.some(
      (other) =>
        other.contains(node) &&
        (other === overlay || ancestors(other).includes(overlay)),
    );

  // Innermost first, skipping any an earlier close took with it. Out of the
  // stack at once: its own `remove` may come later.
  const close_all = (
    overlays: OverlayOptions[],
    reason: "escape" | "outside",
  ) => {
    for (const overlay of overlays.reverse()) {
      const at = open.indexOf(overlay);
      if (at === -1) continue;
      open.splice(at, 1);
      overlay.close(reason);
    }
  };

  return {
    open(overlay: OverlayOptions): OverlayHandle {
      open.push(overlay);
      if (overlay.tip === true) {
        const parents = ancestors(overlay);
        close_all(
          open.filter(
            (other) =>
              other.tip === true &&
              other !== overlay &&
              !parents.includes(other),
          ),
          "outside",
        );
      }
      return {
        holds: (node) => holds(overlay, node),
        remove: () => {
          const at = open.indexOf(overlay);
          if (at !== -1) open.splice(at, 1);
        },
      };
    },

    // Escape closes the innermost overlay in the one the focus is in (a tip
    // in the popover that has the focus), or in the page when the focus is in
    // none; past one it isn't for (a tip out of view), the nearest parent it
    // is for. It keeps that overlay's parents open, and closes the rest (a
    // tip a hover opened elsewhere).
    // True when an overlay took it: the page and the browser don't get it
    // (an extension's popup closes on an Escape the page leaves).
    escape(focused: unknown): boolean {
      const at = open.findLast((overlay) => overlay.contains(focused));
      const escapable = (overlay: OverlayOptions) =>
        overlay.escapable?.() ?? true;
      const scope =
        at === undefined
          ? open
          : open.filter(
              (overlay) => overlay === at || ancestors(overlay).includes(at),
            );
      // The deepest, and of those the last opened.
      const innermost = scope
        .filter(escapable)
        .reduce<OverlayOptions | undefined>(
          (best, overlay) =>
            best === undefined ||
            ancestors(overlay).length >= ancestors(best).length
              ? overlay
              : best,
          undefined,
        );
      const target =
        innermost ??
        (at === undefined ? undefined : ancestors(at).find(escapable));
      const kept = target === undefined ? [] : ancestors(target);
      close_all(
        open.filter((overlay) => !kept.includes(overlay)),
        "escape",
      );
      return target !== undefined;
    },

    // A press that starts and ends outside an overlay, and outside any
    // nested in it, closes it: as the browser's light dismiss, a drag out of
    // it keeps it.
    press(down: unknown, up: unknown) {
      close_all(
        open.filter((overlay) => !holds(overlay, down) && !holds(overlay, up)),
        "outside",
      );
    },
  };
}

const page = create_overlays();
let listening = false;

// Opens an overlay on the page: Escape and presses elsewhere close it.
export function open_overlay(overlay: OverlayOptions): OverlayHandle {
  if (!listening) {
    listening = true;
    // In the capture phase: before what the focus is on handles the key.
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && page.escape(document.activeElement))
          event.preventDefault();
      },
      { capture: true },
    );
    // A swipe ends in a cancel: it scrolls, and closes nothing.
    let down: EventTarget | null = null;
    document.addEventListener(
      "pointerdown",
      (event) => {
        down = event.target;
      },
      { capture: true, passive: true },
    );
    document.addEventListener(
      "pointerup",
      (event) => {
        if (down !== null) page.press(down, event.target);
        down = null;
      },
      { capture: true, passive: true },
    );
    document.addEventListener(
      "pointercancel",
      () => {
        down = null;
      },
      { capture: true, passive: true },
    );
  }
  return page.open(overlay);
}
