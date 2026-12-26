/* global document, window, Event, HTMLElement, KeyboardEvent, PointerEvent */
import { createRoot, createSignal } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import {
  createOverlay,
  in_overlay,
  pressing_in,
  type CreateOverlayOptions,
} from "./overlay";

const button = (name: string) => {
  const element = document.createElement("button");
  element.textContent = name;
  return element;
};

// A box drawn in the top layer.
const box_of = (...stops: HTMLElement[]) => {
  const box = document.createElement("div");
  box.popover = "manual";
  box.append(...stops);
  document.body.append(box);
  return box;
};

let disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers) dispose();
  disposers = [];
  document.body.replaceChildren();
});

// An overlay that opens from `trigger`, with what it was called with.
const overlay = (
  trigger: HTMLElement,
  box: HTMLElement,
  options: Partial<CreateOverlayOptions> = {},
) => {
  const [open, setOpen] = createSignal(false);
  const calls = { place: 0, close: [] as string[] };
  createRoot((dispose) => {
    disposers.push(dispose);
    createOverlay(open, {
      trigger: () => trigger,
      box: () => box,
      placement: { margin: 0, gap: 0 },
      size: () => {
        calls.place++;
        return { width: 100, height: 10 };
      },
      close: (reason) => {
        calls.close.push(reason);
        setOpen(false);
      },
      ...options,
    });
  });
  return { calls, setOpen, box };
};

// A page: a button before the trigger and one after it, and a box with two
// Tab stops at the end of the page.
const page = () => {
  const before = button("before");
  const trigger = button("trigger");
  const after = button("after");
  document.body.append(before, trigger, after);
  const first = button("first");
  const last = button("last");
  const box = box_of(first, last);
  return { before, trigger, after, first, last, box };
};

describe("createOverlay", () => {
  it("shows the box in the top layer and places it while open", () => {
    const { trigger, box } = page();
    const { calls, setOpen } = overlay(trigger, box);
    expect(box.matches(":popover-open")).toBe(false);

    setOpen(true);
    expect(box.matches(":popover-open")).toBe(true);
    expect(calls.place).toBe(1);
    expect(box.style.left).not.toBe("");

    setOpen(false);
    expect(box.matches(":popover-open")).toBe(false);
  });

  it("places it again on any scroll and on resize, in its parent's area", () => {
    const outer = page();
    const area = document.createElement("div");
    area.style.cssText =
      "position: fixed; left: 10px; top: 20px; width: 100px; height: 50px";
    const nested_trigger = button("nested");
    area.append(nested_trigger);
    outer.box.append(area);
    const parent = overlay(outer.trigger, outer.box, { area: () => area });
    const child = overlay(nested_trigger, box_of());

    parent.setOpen(true);
    child.setOpen(true);
    // As wide as the area: it keeps within it, not the window.
    expect(child.box.style.left).toBe("10px");

    area.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("resize"));
    expect(child.calls.place).toBe(3);
    expect(parent.calls.place).toBe(3);
  });

  it("hides a box whose trigger is out of view, and Escape goes on past it", async () => {
    const { trigger, box } = page();
    trigger.style.cssText = "position: fixed; top: -100px";
    const { calls, setOpen } = overlay(trigger, box, {
      hide_out_of_view: true,
    });
    const taken: boolean[] = [];
    const on_key = (event: KeyboardEvent) => taken.push(event.defaultPrevented);
    document.addEventListener("keydown", on_key);
    disposers.push(() => {
      document.removeEventListener("keydown", on_key);
    });

    setOpen(true);
    expect(box.style.visibility).toBe("hidden");
    trigger.style.cssText = "";
    window.dispatchEvent(new Event("resize"));
    expect(box.style.visibility).toBe("");
    await userEvent.keyboard("{Escape}");
    expect(taken).toEqual([true]);

    setOpen(true);
    trigger.style.cssText = "position: fixed; top: -100px";
    window.dispatchEvent(new Event("resize"));
    await userEvent.keyboard("{Escape}");
    // Closed too, but the page gets the key.
    expect(taken).toEqual([true, false]);
    expect(calls.close).toEqual(["escape", "escape"]);
  });

  it("Escape closes a tip nested in a popover first, then the popover", async () => {
    const outer = page();
    const word = button("word");
    outer.box.append(word);
    const popover = overlay(outer.trigger, outer.box);
    const tip = overlay(word, box_of(), { tip: true });
    popover.setOpen(true);
    tip.setOpen(true);

    await userEvent.keyboard("{Escape}");
    expect(tip.calls.close).toEqual(["escape"]);
    expect(popover.calls.close).toEqual([]);

    await userEvent.keyboard("{Escape}");
    expect(popover.calls.close).toEqual(["escape"]);
  });

  it("knows what is in an overlay opened from an area, not its trigger", () => {
    const area = document.createElement("div");
    const trigger = button("word");
    area.append(trigger);
    document.body.append(area);
    const inside = button("link");
    const box = box_of(inside);
    const { setOpen } = overlay(trigger, box);

    expect(in_overlay(inside, area)).toBe(false);
    setOpen(true);
    expect(in_overlay(inside, area)).toBe(true);
    expect(in_overlay(trigger, area)).toBe(false);
    expect(in_overlay(inside, document.createElement("div"))).toBe(false);
  });

  it("a press in the trigger or the box keeps it, one elsewhere closes it", async () => {
    const { trigger, after, first, box } = page();
    const { calls, setOpen } = overlay(trigger, box);
    setOpen(true);

    await userEvent.click(trigger);
    await userEvent.click(first);
    expect(calls.close).toEqual([]);

    await userEvent.click(after);
    expect(calls.close).toEqual(["outside"]);
  });

  it("knows a press in the box is on its way until it ends", () => {
    const { trigger, after, first, box } = page();
    const { setOpen } = overlay(trigger, box);
    setOpen(true);

    first.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    expect(pressing_in(box)).toBe(true);
    expect(pressing_in(after)).toBe(false);
    after.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    expect(pressing_in(box)).toBe(false);
  });

  it("listens to nothing once closed", async () => {
    const { trigger, after, box } = page();
    const { calls, setOpen } = overlay(trigger, box);
    setOpen(true);
    setOpen(false);

    window.dispatchEvent(new Event("resize"));
    trigger.focus();
    await userEvent.keyboard("{Tab}");
    await userEvent.keyboard("{Escape}");
    expect(calls.place).toBe(1);
    expect(document.activeElement).toBe(after);
    expect(calls.close).toEqual([]);
  });
});
