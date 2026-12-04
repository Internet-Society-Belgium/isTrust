import i18n from "@istrust/i18n";
import { expect, type BrowserContext, type TestType } from "@playwright/test";
import { domain, type Variant } from "./offline";
import type { Popup } from "./popup";

// The extension's E2E cases, the same in every browser. Each browser's
// workspace calls `define_extension_tests` with its own `test`, whose
// `open_popup` opens the popup its way.

export interface ExtensionFixtures {
  context: BrowserContext;
  /** Opens the popup in a background tab: for the active tab, or for `query` (`?q=`, what the context menu opens). */
  open_popup: (query?: string) => Promise<Popup>;
  /** A change to the recorded scenario, see variants.ts. */
  variant: Variant;
}

// The popup follows the browser language, set to en-US in both browsers.
const lang = "en";

export function define_extension_tests<
  T extends ExtensionFixtures,
  W extends object,
>(test: TestType<T, W>): void {
  test("checks the active tab", async ({ context, open_popup }) => {
    const tab = await context.newPage();
    await tab.goto(`https://${domain}/`);

    const popup = await open_popup();
    await expect
      .poll(() => popup.text('[data-testid="header-domain"]'))
      .toContain(domain);
    await popup.wait_for_results();

    expect(await popup.ready("registration")).toContain(
      i18n("Registered", lang),
    );
    expect(await popup.ready("dnssec")).toContain(
      i18n("Not protected with", lang),
    );
    expect(await popup.texts('[data-testid="first-visit"]')).toHaveLength(1);
  });

  test("checks a domain from a query", async ({ open_popup }) => {
    const popup = await open_popup(domain);
    await expect
      .poll(() => popup.text('[data-testid="header-domain"]'))
      .toContain(domain);
    await popup.wait_for_results();
    expect(await popup.texts('[data-testid="alert-banner"]')).toEqual([]);
  });

  test.describe("a malicious domain", () => {
    // TypeScript can't check an option against the generic `T`.
    test.use({ variant: "alerts" } as Parameters<typeof test.use>[0]);

    test("shows the alerts", async ({ open_popup }) => {
      const popup = await open_popup(domain);
      await popup.wait_for_results();
      expect(await popup.texts('[data-testid="alert-banner"]')).toEqual([
        expect.stringContaining(i18n("Known to be malicious", lang)),
        expect.stringContaining(
          i18n("Known to redirect to another domain", lang),
        ),
      ]);
    });
  });
}
