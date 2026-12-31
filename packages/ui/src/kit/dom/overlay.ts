/* global AbortController, HTMLElement, document, window */
import { createEffect, createSignal, onCleanup, type Accessor } from "solid-js";
import { in_view, place, type Place, type PlaceOptions } from "./place";

export type OverlayOptions<N = EventTarget> = {
  anchor: N;
  contains(node: N | null): boolean;
  in_box?(node: N | null): boolean;
  close(reason: "escape" | "outside"): void;
  escapable?(): boolean;
  tip?: boolean;
  area?: Element;
};

export type OverlayHandle<N = EventTarget> = {
  remove(): void;
  parent(): OverlayOptions<N> | undefined;
};

export function overlay_stack<N = EventTarget>() {
  type Overlay = OverlayOptions<N>;
  const stack: Overlay[] = [];

  const parent = (overlay: Overlay) =>
    stack
      .slice(0, stack.indexOf(overlay))
      .findLast((other) => other.contains(overlay.anchor));

  const ancestors = (overlay: Overlay) => {
    const all: Overlay[] = [];
    for (let up = parent(overlay); up !== undefined; up = parent(up))
      all.push(up);
    return all;
  };

  // Out of the stack before `close`: the owner's `remove` may come later.
  const close_all = (overlays: Overlay[], reason: "escape" | "outside") => {
    for (const overlay of overlays.reverse()) {
      const at = stack.indexOf(overlay);
      if (at === -1) continue;
      stack.splice(at, 1);
      overlay.close(reason);
    }
  };

  return {
    open(overlay: Overlay): OverlayHandle<N> {
      stack.push(overlay);
      if (overlay.tip === true) {
        const parents = ancestors(overlay);
        close_all(
          stack.filter(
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
          const at = stack.indexOf(overlay);
          if (at !== -1) stack.splice(at, 1);
        },
      };
    },

    // True when an overlay took it: an extension's popup closes on any Escape left.
    escape(focused: N | null): boolean {
      const focused_overlay = stack.findLast((overlay) =>
        overlay.contains(focused),
      );
      const escapable = (overlay: Overlay) => overlay.escapable?.() ?? true;
      const in_focused_overlay =
        focused_overlay === undefined
          ? stack
          : stack.filter(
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
      // With the focus in another overlay, a popover outside it stays: only tips go.
      const beside = (overlay: Overlay) =>
        focused_overlay !== undefined &&
        overlay.tip !== true &&
        overlay !== target &&
        (target === undefined || !ancestors(overlay).includes(target));
      close_all(
        stack.filter((overlay) => !kept.includes(overlay) && !beside(overlay)),
        "escape",
      );
      return target !== undefined;
    },

    in_overlay(node: N | null, from: (anchor: N) => boolean): boolean {
      return stack.some(
        (overlay) => from(overlay.anchor) && overlay.in_box?.(node) === true,
      );
    },

    press(down: N | null, up: N | null) {
      close_all(
        stack.filter(
          (overlay) => !overlay.contains(down) && !overlay.contains(up),
        ),
        "outside",
      );
    },
  };
}

// Without popovers (ADR-0008), the box shows over the page while marked open.
const has_popover =
  typeof HTMLElement !== "undefined" && "showPopover" in HTMLElement.prototype;

function show_box(box: HTMLElement) {
  if (has_popover) box.showPopover();
  else box.setAttribute("data-popover-open", "");
}

function hide_box(box: HTMLElement) {
  if (!has_popover) box.removeAttribute("data-popover-open");
  else if (box.matches(":popover-open")) box.hidePopover();
}

const page = overlay_stack();
let listening = false;
let down: EventTarget | null = null;

export const pressing_in = (node: Node) =>
  down instanceof Node && node.contains(down);

export const in_overlay = (node: EventTarget | null, area: Node) =>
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
      const within = opened.parent()?.area?.getBoundingClientRect();
      const from = trigger.getBoundingClientRect();
      const view = { width: window.innerWidth, height: window.innerHeight };
      if (options.tip === true) {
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
    show_box(box);
    place_box();

    const listeners = new AbortController();
    const { signal } = listeners;
    window.addEventListener("resize", place_box, { passive: true, signal });
    document.addEventListener("scroll", place_box, {
      capture: true,
      passive: true,
      signal,
    });

    onCleanup(() => {
      opened.remove();
      listeners.abort();
      setPlaced(undefined);
      hide_box(box);
    });
  });
  return placed;
}
