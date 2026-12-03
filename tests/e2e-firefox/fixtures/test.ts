import { readFileSync } from "node:fs";
import path from "node:path";
import { test as base, expect, firefox, type Page } from "@playwright/test";
import {
  replay_network,
  type Network,
} from "../../e2e-chrome/fixtures/network";
import { load_scenario } from "../../e2e-chrome/fixtures/scenario";
import { variants, type Variant } from "../../e2e-chrome/fixtures/variants";
import { firefox_path } from "../firefox";
import { Addon, RemoteDebugger, type Console } from "./rdp";

export { expect };

// The Firefox extension (apps/webextension, MV2 build), offline: every request
// is answered from tests/e2e-chrome/scenarios (see its fixtures/network.ts).
//
// Playwright runs Firefox over WebDriver BiDi, which can't install an add-on,
// open an extension page (`page.goto` is refused), or run scripts in one. So
// Firefox also listens on its remote debugging protocol (fixtures/rdp.ts): it
// installs the build as a temporary add-on, opens the popup from the
// background page, and reads the popup's DOM. Playwright still routes the
// popup's requests. Its init scripts don't reach extension pages, so the
// clock isn't frozen and Math.random isn't seeded.

/** The domain of the recorded scenario (tests/e2e-chrome/scenarios/istrust.org.json). */
export const domain = "istrust.org";

const extension_path = path.join(
  import.meta.dirname,
  "../../../apps/webextension/dist/firefox-mv2",
);

/** A fixed UUID, so the extension's pages have known moz-extension:// URLs. */
const extension_uuid = "5c9e1c62-5b1e-4f3a-9d4e-2a1f0b7c8d90";

function extension_id(): string {
  const manifest = JSON.parse(
    readFileSync(path.join(extension_path, "manifest.json"), "utf8"),
  ) as { browser_specific_settings: { gecko: { id: string } } };
  return manifest.browser_specific_settings.gecko.id;
}

/** The popup, read over the remote debugging protocol. */
export class Popup {
  readonly page: Page;
  readonly #console: Console;

  constructor(page: Page, page_console: Console) {
    this.page = page;
    this.#console = page_console;
  }

  /** The text of the first element matching `selector`, or "". */
  async text(selector: string): Promise<string> {
    return await this.#console.evaluate<string>(
      `document.querySelector(${JSON.stringify(selector)})?.textContent ?? ""`,
    );
  }

  /** The texts of every element matching `selector`. */
  async texts(selector: string): Promise<string[]> {
    return await this.#console.evaluate<string[]>(
      `[...document.querySelectorAll(${JSON.stringify(selector)})].map((element) => element.textContent)`,
    );
  }

  /** The content of a result item once its data arrived, e.g. `ready("dnssec")`. */
  async ready(testid: string): Promise<string> {
    return await this.text(`[data-testid="${testid}"] [data-state="ready"]`);
  }

  /** Every result item's state, e.g. `dnssec=ready registration=loading`. */
  async states(): Promise<string> {
    return await this.#console.evaluate<string>(
      `[...document.querySelectorAll("[data-state]")].map((element) => (element.closest("[data-testid]")?.dataset.testid ?? "?") + "=" + element.dataset.state).join(" ")`,
    );
  }

  /**
   * Waits until the checks have finished, the same way as
   * tests/e2e-chrome's `wait_for_results`: the DNSSEC and registration items
   * settle, then nothing is loading. On a timeout, the error shows the states.
   */
  async wait_for_results(timeout = 60_000): Promise<void> {
    const settled = `["dnssec", "registration"].every((testid) => document.querySelector('[data-testid="' + testid + '"] :is([data-state="ready"], [data-state="empty"], [data-state="error"])')) && document.querySelector('[data-state="loading"]') === null`;
    await expect
      .poll(
        async () =>
          (await this.#console.evaluate<boolean>(settled))
            ? "finished"
            : await this.states(),
        { message: "the checks finish", timeout },
      )
      .toBe("finished");
  }
}

export interface Options {
  /** A change to the recorded scenario, see tests/e2e-chrome/fixtures/variants.ts. */
  variant: Variant;
}

interface Fixtures {
  network: Network;
  addon: Addon;
  /** Opens the popup in a background tab, like the context menu (`?q=`) or the toolbar button. */
  open_popup: (query?: string) => Promise<Popup>;
}

interface WorkerFixtures {
  /** One remote debugging port per worker, as each test launches its own Firefox. */
  debugger_port: number;
}

export const test = base.extend<Options & Fixtures, WorkerFixtures>({
  variant: ["recorded", { option: true }],

  debugger_port: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use, worker_info) => {
      await use(6100 + worker_info.parallelIndex);
    },
    { scope: "worker" },
  ],

  context: async ({ debugger_port }, use) => {
    const context = await firefox.launchPersistentContext("", {
      channel: "moz-firefox",
      executablePath: firefox_path,
      args: ["--start-debugger-server"],
      firefoxUserPrefs: {
        "devtools.debugger.remote-enabled": true,
        "devtools.chrome.enabled": true,
        "devtools.debugger.prompt-connection": false,
        "devtools.debugger.remote-port": debugger_port,
        "extensions.webextensions.uuids": JSON.stringify({
          [extension_id()]: extension_uuid,
        }),
        // The popup follows the browser language.
        "intl.locale.requested": "en-US",
      },
    });
    await use(context);
    await context.close();
  },

  // Auto: every test runs offline.
  network: [
    async ({ context, variant }, use) => {
      const scenario = variants[variant](load_scenario(domain));
      const network = await replay_network(context, scenario, {
        unseeded: true,
      });
      await use(network);
      expect(
        network.unexpected,
        "requests with no recorded response (run `npm run record:e2e`, or stub them)",
      ).toEqual([]);
    },
    { auto: true },
  ],

  // Depends on `context`, unused: Firefox must be running to install the add-on.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  addon: async ({ context, debugger_port }, use) => {
    const client = await RemoteDebugger.connect(debugger_port);
    await use(await Addon.install(client, extension_path));
    client.close();
  },

  // Without a query, the popup analyzes the active tab: it opens in a
  // background tab, so the tab under test stays active.
  open_popup: async ({ context, addon }, use) => {
    const background = await addon.console("_generated_background_page");
    await use(async (query?: string) => {
      const url = `moz-extension://${extension_uuid}/popup.html${
        query === undefined ? "" : `?q=${encodeURIComponent(query)}`
      }`;
      const opened = context.waitForEvent("page");
      const loaded = addon.console("popup.html");
      await background.evaluate(
        `void browser.tabs.create({ url: ${JSON.stringify(url)}, active: false })`,
      );
      return new Popup(await opened, await loaded);
    });
  },
});
