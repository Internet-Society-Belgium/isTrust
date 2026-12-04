import { readFileSync } from "node:fs";
import path from "node:path";
import { test as base, firefox } from "@playwright/test";
import type { ExtensionFixtures } from "e2e-shared/extension-tests";
import { go_offline, type Network, type Variant } from "e2e-shared/offline";
import { Popup } from "e2e-shared/popup";
import { firefox_path } from "../firefox";
import { Addon, RemoteDebugger } from "./rdp";

// The Firefox extension (apps/webextension, MV2 build), offline: every request
// is answered from tests/e2e-shared/scenarios (see tests/e2e-shared/src/offline.ts).
//
// Playwright runs Firefox over WebDriver BiDi, which can't install an add-on,
// open an extension page (`page.goto` is refused), or run scripts in one. So
// Firefox also listens on its remote debugging protocol (src/fixtures/rdp.ts): it
// installs the build as a temporary add-on, opens the popup from the
// background page, and evaluates the `Popup` reads in it. Playwright still routes the
// popup's requests. Its init scripts don't reach extension pages, so the
// clock isn't frozen and Math.random isn't seeded.

const extension_path = path.join(
  import.meta.dirname,
  "../../../../apps/webextension/dist/firefox-mv2",
);

/** A fixed UUID, so the extension's pages have known moz-extension:// URLs. */
const extension_uuid = "5c9e1c62-5b1e-4f3a-9d4e-2a1f0b7c8d90";

function extension_id(): string {
  const manifest = JSON.parse(
    readFileSync(path.join(extension_path, "manifest.json"), "utf8"),
  ) as { browser_specific_settings: { gecko: { id: string } } };
  return manifest.browser_specific_settings.gecko.id;
}

export interface Options {
  /** A change to the recorded scenario, see tests/e2e-shared/src/variants.ts. */
  variant: Variant;
}

interface Fixtures {
  network: Network;
  addon: Addon;
  open_popup: ExtensionFixtures["open_popup"];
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
      const network = await go_offline(context, { variant, seedable: false });
      await use(network);
      network.verify();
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
      await opened;
      const popup_console = await loaded;
      return new Popup((expression) => popup_console.evaluate(expression));
    });
  },
});
