// The Firefox extension (apps/webextension, MV2 build), offline: every service
// answers from tests/e2e-chrome/scenarios/istrust.org.json. The same cases as
// tests/e2e-chrome/tests/extension.spec.ts.
import i18n from "@istrust/i18n";
import { domain, expect, test } from "../fixtures/test";

// The popup follows the browser language: en-US (intl.locale.requested).
const lang = "en";

test("checks the active tab", async ({ context, open_popup }) => {
  const tab = await context.newPage();
  await tab.goto(`https://${domain}/`);

  const popup = await open_popup();
  await expect
    .poll(() => popup.text('[data-testid="header-domain"]'))
    .toContain(domain);
  await popup.wait_for_results();

  expect(await popup.ready("registration")).toContain(i18n("Registered", lang));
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
  test.use({ variant: "alerts" });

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
