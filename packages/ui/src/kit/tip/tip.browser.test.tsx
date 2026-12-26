/* global HTMLElement */
import { render } from "solid-js/web";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { Tip } from ".";

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
});

// Two tips of `kind` side by side, with a button after them.
const tips = (kind: "label" | "toggletip" | "control") => {
  const root = document.createElement("div");
  document.body.append(root);
  dispose = render(
    () => (
      <>
        <Tip kind={kind} content="First tip">
          first
        </Tip>{" "}
        <Tip kind={kind} content="Second tip">
          second
        </Tip>
        <button>after</button>
      </>
    ),
    root,
  );
  const [first, second] = document.querySelectorAll<HTMLElement>(
    "[data-testid=tip-trigger]",
  );
  const [first_tip, second_tip] =
    document.querySelectorAll<HTMLElement>("[data-testid=tip]");
  return { first, second, first_tip, second_tip };
};

const shown = (tip: HTMLElement) => tip.matches(":popover-open");

describe("Tip", () => {
  it("opens on a hover, and closes when the pointer leaves", async () => {
    const { first, first_tip } = tips("control");
    await userEvent.hover(first);
    await expect.poll(() => shown(first_tip)).toBe(true);

    await userEvent.hover(document.querySelector("button") as HTMLElement);
    await expect.poll(() => shown(first_tip)).toBe(false);
  });

  it("opens on Tab, and Escape closes it with the focus kept", async () => {
    const { first, first_tip } = tips("toggletip");
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(first);
    await expect.poll(() => shown(first_tip)).toBe(true);

    await userEvent.keyboard("{Escape}");
    expect(shown(first_tip)).toBe(false);
    expect(document.activeElement).toBe(first);
  });

  it("a toggletip opens on a click and closes on the second", async () => {
    const { first, first_tip } = tips("toggletip");
    await userEvent.click(first);
    expect(shown(first_tip)).toBe(true);
    await userEvent.click(first);
    expect(shown(first_tip)).toBe(false);
  });

  it("the end of a text selection is no click", () => {
    const { first, first_tip } = tips("toggletip");
    const selection = window.getSelection();
    selection?.selectAllChildren(first);
    first.click();
    expect(shown(first_tip)).toBe(false);

    selection?.removeAllRanges();
    first.click();
    expect(shown(first_tip)).toBe(true);
  });

  it("shows one tip at a time", async () => {
    const { first, second, first_tip, second_tip } = tips("toggletip");
    await userEvent.click(first);
    await userEvent.click(second);
    expect(shown(second_tip)).toBe(true);
    expect(shown(first_tip)).toBe(false);
  });
});
