import { describe, expect, it } from "vitest";
import { overlay_stack } from "./overlay";

// As `createOverlay` opens them: only a tip is ever out of view, and so not escapable.
const overlay = (
  closed: string[],
  name: string,
  anchor: string,
  nodes: string[],
  tip?: { in_view: boolean },
) => ({
  anchor,
  contains: (node: string | null) =>
    node === anchor || (node !== null && nodes.includes(node)),
  close: () => {
    closed.push(name);
  },
  escapable: () => tip?.in_view ?? true,
  tip: tip !== undefined,
  in_box: (node: string | null) => node !== null && nodes.includes(node),
});

const shown = { in_view: true };
const out_of_view = { in_view: false };

const popover_with_tip = (tip = shown) => {
  const closed: string[] = [];
  const page = overlay_stack<string>();
  const popover = page.open(
    overlay(closed, "popover", "button", ["content", "word", "tip"]),
  );
  return {
    closed,
    page,
    popover,
    tip: page.open(overlay(closed, "tip", "word", ["tip"], tip)),
  };
};

// A popover, and a word's tip outside it.
const popover_beside_tip = (tip = shown) => {
  const closed: string[] = [];
  const page = overlay_stack<string>();
  page.open(overlay(closed, "popover", "button", ["content"]));
  page.open(overlay(closed, "tip", "word", ["tip"], tip));
  return { closed, page };
};

describe("overlays", () => {
  it("Escape closes a tip in the focused popover, not the popover", () => {
    const { closed, page } = popover_with_tip();
    expect(page.escape("content")).toBe(true);
    expect(closed).toEqual(["tip"]);
  });

  it("Escape in a tip closes it only", () => {
    const { closed, page } = popover_with_tip();
    page.escape("tip");
    expect(closed).toEqual(["tip"]);
  });

  it("Escape goes on to the popover past a tip out of view", () => {
    const { closed, page } = popover_with_tip(out_of_view);
    page.escape("word");
    expect(closed).toEqual(["tip", "popover"]);
  });

  it("Escape with the focus in no overlay closes the innermost first", () => {
    const { closed, page, tip } = popover_with_tip();
    page.escape("page");
    expect(closed).toEqual(["tip"]);
    tip.remove();
    page.escape("page");
    expect(closed).toEqual(["tip", "popover"]);
  });

  it("Escape on a word outside an open popover closes the word's tip first", () => {
    const { closed, page } = popover_beside_tip();
    expect(page.escape("word")).toBe(true);
    expect(closed).toEqual(["tip"]);
    expect(page.escape("word")).toBe(true);
    expect(closed).toEqual(["tip", "popover"]);
  });

  it("Escape on a word outside an open popover, its tip out of view, closes the popover", () => {
    const { closed, page } = popover_beside_tip(out_of_view);
    expect(page.escape("word")).toBe(true);
    expect(closed).toEqual(["tip", "popover"]);
  });

  it.each(["button", "content"])(
    "Escape in a popover (%s) closes it and a tip a hover opened outside it",
    (focused) => {
      const { closed, page } = popover_beside_tip();
      expect(page.escape(focused)).toBe(true);
      expect(closed).toEqual(["tip", "popover"]);
    },
  );

  it("Escape with only a tip out of view open is the page's", () => {
    const closed: string[] = [];
    const page = overlay_stack<string>();
    page.open(overlay(closed, "tip", "word", ["tip"], out_of_view));
    expect(page.escape("page")).toBe(false);
    expect(closed).toEqual(["tip"]);
  });

  it("a press on a tip in a popover keeps both open", () => {
    const { closed, page } = popover_with_tip();
    page.press("tip", "tip");
    expect(closed).toEqual([]);
  });

  it("a press in the popover closes its tip only", () => {
    const { closed, page } = popover_with_tip();
    page.press("content", "content");
    expect(closed).toEqual(["tip"]);
  });

  it("a drag out of the popover, or into it, keeps it open", () => {
    const { closed, page } = popover_with_tip();
    page.press("content", "page");
    page.press("page", "content");
    expect(closed).toEqual(["tip"]);
  });

  it("a press on a tip that isn't the popover's closes the popover", () => {
    const { closed, page } = popover_beside_tip();
    page.press("tip", "tip");
    expect(closed).toEqual(["popover"]);
  });

  it("a tip opening closes the other tips, not its parents nor popovers", () => {
    const closed: string[] = [];
    const page = overlay_stack<string>();
    const tip = (name: string, anchor: string, nodes: string[]) =>
      overlay(closed, name, anchor, nodes, shown);
    page.open(
      overlay(closed, "popover", "button", ["content", "word", "word tip"]),
    );
    page.open(tip("word tip", "word", ["word tip"]));
    page.open(tip("row tip", "row", ["row tip", "term", "term tip"]));
    expect(closed).toEqual(["word tip"]);
    page.open(tip("term tip", "term", ["term tip"]));
    expect(closed).toEqual(["word tip"]);
  });

  it("a tip in a popover has the popover as its parent", () => {
    const { popover, tip } = popover_with_tip();
    expect(tip.parent()?.anchor).toBe("button");
    expect(popover.parent()).toBeUndefined();
  });

  it("a removed overlay is closed no more", () => {
    const { closed, page, tip } = popover_with_tip();
    tip.remove();
    page.press("page", "page");
    expect(closed).toEqual(["popover"]);
  });

  it("finds what is in an overlay opened from where it is asked", () => {
    const { page, tip } = popover_with_tip();
    const in_content = (anchor: string) => anchor === "word";
    expect(page.in_overlay("tip", in_content)).toBe(true);
    expect(page.in_overlay("word", in_content)).toBe(false);
    tip.remove();
    expect(page.in_overlay("tip", in_content)).toBe(false);
  });
});
