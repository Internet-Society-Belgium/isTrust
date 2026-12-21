// The Chrome extension (apps/webextension, MV3 build), offline: every service
// answers from scenarios/istrust.org.json. Chromium also covers Edge.
import i18n from "@istrust/i18n";
import { fake_history } from "../fixtures/history";
import {
  domain,
  expect,
  ready,
  extension_test as test,
  wait_for_results,
} from "../fixtures/test";

// The popup follows the browser language: en-US in Playwright's Chromium.
const lang = "en";

test("checks the active tab", async ({ context, open_popup }) => {
  const tab = await context.newPage();
  await tab.goto(`https://${domain}/`);

  const popup = await open_popup();
  await expect(popup.getByTestId("header-domain")).toContainText(domain);
  await wait_for_results(popup);

  await expect(ready(popup, "registration")).toContainText(
    i18n("Registered", lang),
  );
  await expect(ready(popup, "dnssec")).toContainText(
    i18n("Not protected with", lang),
  );
  await expect(popup.getByTestId("first-visit")).toBeVisible();
});

// History is an optional permission: a new install hasn't granted it, so the
// Visit section offers it instead of the visits.
test("asks before reading the history", async ({ open_popup }) => {
  const popup = await open_popup(domain);
  await wait_for_results(popup);
  await expect(
    popup.getByRole("button", { name: i18n("Allow access to history", lang) }),
  ).toBeVisible();
});

test("reads the history once the user allows it", async ({
  context,
  open_popup,
}) => {
  await fake_history(context, `https://${domain}/`, 30);
  const popup = await open_popup(domain);
  await wait_for_results(popup);
  await expect(ready(popup, "first-visit")).toHaveCount(0);

  await popup
    .getByRole("button", { name: i18n("Allow access to history", lang) })
    .click();

  await wait_for_results(popup);
  await expect(ready(popup, "first-visit")).toContainText(
    i18n("First visited", lang),
  );
  await expect(
    popup.getByRole("button", { name: i18n("Allow access to history", lang) }),
  ).toHaveCount(0);
});

test("checks a domain from the context menu", async ({ open_popup }) => {
  const popup = await open_popup(domain);
  await expect(popup.getByTestId("header-domain")).toContainText(domain);
  await wait_for_results(popup);
  await expect(popup.getByTestId("banner")).toHaveCount(0);
});

test.describe("a malicious domain", () => {
  test.use({ variant: "alerts" });

  test("shows the alerts", async ({ open_popup }) => {
    const popup = await open_popup(domain);
    await wait_for_results(popup);
    await expect(popup.getByTestId("banner")).toContainText([
      i18n("Known to be malicious", lang),
      i18n("Known to redirect to another domain", lang),
    ]);
  });
});
