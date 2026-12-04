import { expect } from "@playwright/test";

/** Runs a JavaScript expression in the popup page, and returns its value. */
export type Evaluate = <T>(expression: string) => Promise<T>;

/**
 * The extension popup, read through the expressions it evaluates in the page:
 * Chrome evaluates them with Playwright, Firefox over its remote debugging
 * protocol (tests/e2e-firefox/src/fixtures/rdp.ts), where Playwright can't reach.
 */
export class Popup {
  readonly #evaluate: Evaluate;

  constructor(evaluate: Evaluate) {
    this.#evaluate = evaluate;
  }

  /** The text of the first element matching `selector`, or "". */
  async text(selector: string): Promise<string> {
    return await this.#evaluate<string>(
      `document.querySelector(${JSON.stringify(selector)})?.textContent ?? ""`,
    );
  }

  /** The texts of every element matching `selector`. */
  async texts(selector: string): Promise<string[]> {
    return await this.#evaluate<string[]>(
      `[...document.querySelectorAll(${JSON.stringify(selector)})].map((element) => element.textContent)`,
    );
  }

  /** The content of a result item once its data arrived, e.g. `ready("dnssec")`, or "". */
  async ready(testid: string): Promise<string> {
    return await this.text(`[data-testid="${testid}"] [data-state="ready"]`);
  }

  /** Every result item's state, e.g. `dnssec=ready registration=loading`. */
  async states(): Promise<string> {
    return await this.#evaluate<string>(
      `[...document.querySelectorAll("[data-state]")].map((element) => (element.closest("[data-testid]")?.dataset.testid ?? "?") + "=" + element.dataset.state).join(" ")`,
    );
  }

  /**
   * Waits until the checks have finished: the DNSSEC and registration items
   * settle (`ready`, `empty` or `error`), then nothing is loading. Before its
   * data arrives, an item shows as `unavailable` or `loading`. On a timeout,
   * the error shows every item's state.
   */
  async wait_for_results(timeout = 60_000): Promise<void> {
    const settled = `["dnssec", "registration"].every((testid) => document.querySelector('[data-testid="' + testid + '"] :is([data-state="ready"], [data-state="empty"], [data-state="error"])')) && document.querySelector('[data-state="loading"]') === null`;
    await expect
      .poll(
        async () =>
          (await this.#evaluate<boolean>(settled))
            ? "finished"
            : await this.states(),
        { message: "the checks finish", timeout },
      )
      .toBe("finished");
  }
}
