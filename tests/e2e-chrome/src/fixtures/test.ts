import path from "node:path";
import {
  test as base,
  chromium,
  expect,
  type BrowserContext,
  type Locator,
  type Page,
} from "@playwright/test";
import type { ExtensionFixtures } from "e2e-shared/extension-tests";
import { go_offline, type Network, type Variant } from "e2e-shared/offline";
import { Popup } from "e2e-shared/popup";

export { domain } from "e2e-shared/offline";
export { expect };

/** Live runs and the recorder: some services (crt.sh in particular) take minutes. */
export const live_timeout = 4 * 60_000;

const extension_path = path.join(
  import.meta.dirname,
  "../../../../apps/webextension/dist/chrome-mv3",
);

export interface Options {
  /** A change to the recorded scenario, see tests/e2e-shared/src/variants.ts. */
  variant: Variant;
  /** Live projects: no stubs, no frozen clock, real services. */
  live: boolean;
}

interface Fixtures {
  network: Network | undefined;
}

export const test = base.extend<Options & Fixtures>({
  variant: ["recorded", { option: true }],
  live: [false, { option: true }],

  // Auto: every test runs offline unless its project is live (see
  // tests/e2e-shared/src/offline.ts).
  network: [
    async ({ context, variant, live }, use) => {
      if (live) {
        await use(undefined);
        return;
      }
      const network = await go_offline(context, { variant });
      await use(network);
      network.verify();
    },
    { auto: true },
  ],
});

export interface ChromeExtension {
  context: BrowserContext;
  open_popup: ExtensionFixtures["open_popup"];
}

/**
 * A Chromium with the extension loaded. It only loads in a persistent
 * context, with Chromium's new headless mode (`channel: "chromium"`): the
 * default headless shell can't run extensions.
 *
 * Without a query, the popup analyzes the active tab. Playwright can't reach
 * the toolbar popup itself, so the popup page opens in a background tab: the
 * tab under test stays active, and the popup reads it as it would from the
 * toolbar. With a query, it opens detached (`?q=`), as the context menu does.
 */
export async function chrome_extension(): Promise<ChromeExtension> {
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    args: [
      `--disable-extensions-except=${extension_path}`,
      `--load-extension=${extension_path}`,
    ],
  });

  const open_popup = async (query?: string): Promise<Popup> => {
    const service_worker =
      context.serviceWorkers().at(0) ??
      (await context.waitForEvent("serviceworker"));
    const url = `chrome-extension://${new URL(service_worker.url()).host}/popup.html`;
    let page: Page;
    if (query === undefined) {
      const opened = context.waitForEvent("page");
      await service_worker.evaluate(
        (popup_url) => chrome.tabs.create({ url: popup_url, active: false }),
        url,
      );
      page = await opened;
    } else {
      page = await context.newPage();
      await page.goto(`${url}?q=${encodeURIComponent(query)}`);
    }
    await page.waitForLoadState();
    return new Popup((expression) => page.evaluate(expression));
  };

  return { context, open_popup };
}

export const extension_test = test.extend<
  Pick<ExtensionFixtures, "open_popup"> & { extension: ChromeExtension }
>({
  // eslint-disable-next-line no-empty-pattern
  extension: async ({}, use) => {
    const extension = await chrome_extension();
    await use(extension);
    await extension.context.close();
  },

  context: async ({ extension }, use) => {
    await use(extension.context);
  },

  open_popup: async ({ extension }, use) => {
    await use(extension.open_popup);
  },
});

/** The content of a result item once its data arrived, e.g. `ready(page, "dnssec")`. */
export function ready(page: Page, testid: string): Locator {
  return page.getByTestId(testid).locator('[data-state="ready"]');
}

const settled =
  '[data-state="ready"], [data-state="empty"], [data-state="error"]';

/**
 * Waits until the checks have finished. Before its data arrives, an item shows
 * as `unavailable` (no data yet) or `loading`, so wait for the DNSSEC and
 * registration items to settle, then for nothing to be loading.
 */
export async function wait_for_results(
  page: Page,
  timeout = 60_000,
): Promise<void> {
  for (const testid of ["dnssec", "registration"]) {
    await expect(
      page.getByTestId(testid).locator(settled).first(),
    ).toBeAttached({ timeout });
  }
  await expect(page.locator('[data-state="loading"]')).toHaveCount(0, {
    timeout,
  });
}
