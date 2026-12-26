/* global AbortController, document, window */
import { createEffect, createSignal, onCleanup, type Accessor } from "solid-js";
import { in_view, place, type Place, type PlaceOptions } from "./place";

export type OverlayOptions = {
  anchor: unknown;
  // eslint-disable-next-line no-unused-vars
  contains(node: unknown): boolean;
  // eslint-disable-next-line no-unused-vars
  in_box?(node: unknown): boolean;
  // eslint-disable-next-line no-unused-vars
  close(reason: "escape" | "outside"): void;
  escapable?(): boolean;
  tip?: boolean;
  area?: unknown;
};

export type OverlayHandle = {
  remove(): void;
  parent(): OverlayOptions | undefined;
};

export function create_overlays() {
  const open: OverlayOptions[] = [];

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

  // Out of the stack before `close`: the owner's `remove` may come later.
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

    // True when an overlay took it: an extension's popup closes on an Escape
    // the page leaves.
    escape(focused: unknown): boolean {
      const focused_overlay = open.findLast((overlay) =>
        overlay.contains(focused),
      );
      const escapable = (overlay: OverlayOptions) =>
        overlay.escapable?.() ?? true;
      const in_focused_overlay =
        focused_overlay === undefined
          ? open
          : open.filter(
              (overlay) =>
                overlay === focused_overlay ||
                ancestors(overlay).includes(focused_overlay),
            );
      // Opened last is nested deepest: one tip shows at a time.
      const innermost = in_focused_overlay.filter(escapable).at(-1);
      const target =
        innermost ??
        (focused_overlay === undefined
          ? undefined
          : ancestors(focused_overlay).find(escapable));
      const kept = target === undefined ? [] : ancestors(target);
      close_all(
        open.filter((overlay) => !kept.includes(overlay)),
        "escape",
      );
      return target !== undefined;
    },

    // eslint-disable-next-line no-unused-vars
    in_overlay(node: unknown, from: (anchor: unknown) => boolean): boolean {
      return open.some(
        (overlay) => from(overlay.anchor) && overlay.in_box?.(node) === true,
      );
    },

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
let down: EventTarget | null = null;

export const pressing_in = (node: Node) =>
  down instanceof Node && node.contains(down);

export const in_overlay = (node: unknown, area: Node) =>
  page.in_overlay(
    node,
    (anchor) => anchor instanceof Node && area.contains(anchor),
  );

function open_overlay(overlay: OverlayOptions): OverlayHandle {
  if (!listening) {
    listening = true;
    // Captured: before the focused element handles the key.
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && page.escape(document.activeElement))
          event.preventDefault();
      },
      { capture: true },
    );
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
    // A swipe ends in a cancel: it scrolls, and closes nothing.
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
  trigger: () => HTMLElement;
  box: () => HTMLElement;
  area?: () => HTMLElement;
  placement: Omit<PlaceOptions, "within">;
  size(): { width: number; height: number };
  hide_out_of_view?: boolean;
};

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
