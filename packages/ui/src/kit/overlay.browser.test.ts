/* global document, window, Event, HTMLElement, PointerEvent */
import { createRoot, createSignal } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import {
  createOverlay,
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
  const calls = {
    place: [] as (DOMRect | undefined)[],
    close: [] as string[],
  };
  createRoot((dispose) => {
    disposers.push(dispose);
    createOverlay(open, {
      trigger: () => trigger,
      box: () => box,
      place: (parent) => calls.place.push(parent),
      close: (reason) => {
        calls.close.push(reason);
        setOpen(false);
      },
      ...options,
    });
  });
  return { calls, setOpen };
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
    expect(calls.place).toEqual([undefined]);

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
    const rect = area.getBoundingClientRect();
    expect(child.calls.place.at(-1)?.toJSON()).toEqual(rect.toJSON());

    area.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("resize"));
    expect(child.calls.place).toHaveLength(3);
    expect(parent.calls.place).toHaveLength(3);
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
    expect(calls.place).toHaveLength(1);
    expect(document.activeElement).toBe(after);
    expect(calls.close).toEqual([]);
  });
});
