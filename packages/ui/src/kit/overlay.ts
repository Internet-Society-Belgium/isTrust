/* global AbortController, document, window */
import { createEffect, createSignal, onCleanup, type Accessor } from "solid-js";
import { in_view, place, type Place, type PlaceOptions } from "./place";

// Overlays (`CONTEXT.md`): what Escape or a press elsewhere closes, a popover
// or a tip, drawn in the top layer. They nest: a tip in a popover is its
// child. Each is drawn right after what it opens from, not at the end of the
// page: what it holds is in what it is nested in, and Tab goes into it and on
// past it as the page's order says. `createOverlay` is the one way in; the
// stack below it has no DOM.

export type OverlayOptions = {
  // Where it opened from (what a tip wraps, a popover's button): an overlay
  // open before it that contains it is its parent.
  anchor: unknown;
  // Its nodes, its anchor included, and those of any overlay nested in it.
  // eslint-disable-next-line no-unused-vars
  contains(node: unknown): boolean;
  // Its box's nodes, those of any overlay nested in it too, not its anchor.
  // eslint-disable-next-line no-unused-vars
  in_box?(node: unknown): boolean;
  // Escape or a press elsewhere. The owner closes it, and gives the focus
  // back on Escape when it wants.
  // eslint-disable-next-line no-unused-vars
  close(reason: "escape" | "outside"): void;
  // Escape is its own now. A tip scrolled out of view lets it through.
  escapable?(): boolean;
  // A tip: opening it closes any other tip but its parents.
  tip?: boolean;
  // What an overlay nested in it keeps within.
  area?: unknown;
};

export type OverlayHandle = {
  // It closed: Escape and presses no longer reach it.
  remove(): void;
  // The overlay it is nested in, if any.
  parent(): OverlayOptions | undefined;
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
        parent: () => parent(overlay),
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
      // One tip shows at a time, beside its parents: the last opened is the
      // deepest.
      const innermost = scope.filter(escapable).at(-1);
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

    // `node` is in the box of an open overlay that opened from what `from`
    // says (a slider's area): what is in it in the page, not on screen.
    // eslint-disable-next-line no-unused-vars
    in_overlay(node: unknown, from: (anchor: unknown) => boolean): boolean {
      return open.some(
        (overlay) => from(overlay.anchor) && overlay.in_box?.(node) === true,
      );
    },

    // A press that starts and ends outside an overlay, and outside any
    // nested in it, closes it: as the browser's light dismiss, a drag out of
    // it keeps it.
    press(down: unknown, up: unknown) {
      close_all(
        open.filter(
          (overlay) => !overlay.contains(down) && !overlay.contains(up),
        ),
        "outside",
      );
    },
  };
}

const page = create_overlays();
let listening = false;
// Where the press on its way started, if one is.
let down: EventTarget | null = null;

// A press that started in `node` is on its way.
export const pressing_in = (node: Node) =>
  down instanceof Node && node.contains(down);

// `node` is in a tip or a popover that opened from in `area`.
export const in_overlay = (node: unknown, area: Node) =>
  page.in_overlay(
    node,
    (anchor) => anchor instanceof Node && area.contains(anchor),
  );

// Opens an overlay on the page: Escape and presses elsewhere close it.
function open_overlay(overlay: OverlayOptions): OverlayHandle {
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

export type CreateOverlayOptions = Pick<OverlayOptions, "close" | "tip"> & {
  // What it opens from (what a tip wraps, a popover's button), and the box
  // drawn in the top layer (`popover="manual"`), mounted while it is open,
  // right after it in the page.
  trigger: () => HTMLElement;
  box: () => HTMLElement;
  // What an overlay nested in it keeps within: the box, unless it is wider
  // than what it shows (a popover's box is the window, for its arrow).
  area?: () => HTMLElement;
  // Where the box goes (`place`); a nested one keeps within its parent's
  // area.
  placement: Omit<PlaceOptions, "within">;
  // What is placed, measured each time it is placed.
  size(): { width: number; height: number };
  // Hidden while what it opens from is out of view (scrolled away, or on its
  // way in as the focus scrolls to it), and Escape passes it by: it has
  // nothing to point at. A popover stays, as the focus may be in it.
  hide_out_of_view?: boolean;
};

// An overlay, while `open()` holds: in the top layer, in place (on open, on
// any scroll, a box's inside the page too, and on resize), and closed by
// Escape and presses elsewhere. It gives where it last placed the box (for
// an arrow), while open.
export function createOverlay(
  open: Accessor<boolean>,
  options: CreateOverlayOptions,
): Accessor<Place | undefined> {
  const [placed, setPlaced] = createSignal<Place>();
  createEffect(() => {
    if (!open()) return;
    const trigger = options.trigger();
    const box = options.box();
    let shown = true;
    const opened = open_overlay({
      close: options.close,
      escapable: () => shown,
      tip: options.tip,
      anchor: trigger,
      area: options.area?.() ?? box,
      contains: (node) =>
        node instanceof Node && (trigger.contains(node) || box.contains(node)),
      in_box: (node) => node instanceof Node && box.contains(node),
    });

    const place_box = () => {
      const area = opened.parent()?.area;
      const within =
        area instanceof Element ? area.getBoundingClientRect() : undefined;
      const from = trigger.getBoundingClientRect();
      const view = { width: window.innerWidth, height: window.innerHeight };
      if (options.hide_out_of_view === true) {
        shown = in_view(from, view, within);
        box.style.visibility = shown ? "" : "hidden";
      }
      const at = place(from, options.size(), view, {
        ...options.placement,
        within,
      });
      box.style.left = `${at.x.toString()}px`;
      box.style.top = `${at.y.toString()}px`;
      setPlaced(at);
    };
    box.showPopover();
    place_box();

    const listening = new AbortController();
    const { signal } = listening;
    // Only `window` receives `resize`.
    window.addEventListener("resize", place_box, { passive: true, signal });
    document.addEventListener("scroll", place_box, {
      capture: true,
      passive: true,
      signal,
    });

    onCleanup(() => {
      opened.remove();
      listening.abort();
      setPlaced(undefined);
      if (box.matches(":popover-open")) box.hidePopover();
    });
  });
  return placed;
}
