// The website (apps/website), offline: every service answers from
// scenarios/istrust.org.json. Texts are checked through @istrust/i18n, so the
// same assertions hold in every language.
import i18n, { translatedLangs } from "@istrust/i18n";
import {
  domain,
  expect,
  ready,
  test,
  wait_for_results,
} from "../fixtures/test";

for (const lang of translatedLangs) {
  test.describe(lang, () => {
    test("home page loads", async ({ page }) => {
      await page.goto(`/${lang}/`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator('form input[type="q"]')).toBeVisible();
      await expect(page.getByTestId("header-domain")).toContainText(
        i18n("Domain name", lang),
      );
    });

    test("checks a domain from the URL", async ({ page }) => {
      await page.goto(`/${lang}/#${domain}`);
      await expect(page.getByTestId("header-domain")).toContainText(domain);
      await wait_for_results(page);

      await expect(ready(page, "registration")).toContainText(
        i18n("Registered", lang),
      );
      await expect(ready(page, "dnssec")).toContainText(
        i18n("Not protected with", lang),
      );
      await expect(page.getByTestId("banner")).toHaveCount(0);
      await expect(
        page.getByTestId("first-visit").locator('[data-state="unavailable"]'),
      ).toBeVisible();
      await expect(
        page.getByText(i18n("Only available in the extension", lang)),
      ).toBeVisible();
    });
  });
}

test("checks a domain typed in the search bar", async ({ page }) => {
  await page.goto("/en/");
  await page.locator('form input[type="q"]').fill(domain);
  await page.locator('form input[type="q"]').press("Enter");

  await expect(page).toHaveURL(new RegExp(`#${domain.replace(".", "\\.")}$`));
  await expect(page.getByTestId("header-domain")).toContainText(domain);
  await wait_for_results(page);
});

test("shows the owner from whois while the certificate is on its way", async ({
  page,
}) => {
  let answer_certificate = () => {};
  const held = new Promise<void>((resolve) => {
    answer_certificate = resolve;
  });
  await page.route("https://api.certspotter.com/**", async (route) => {
    await held;
    await route.fallback();
  });

  await page.goto(`/en/#${domain}`);
  const organization = ready(page, "organization");
  const pending = organization.locator('[data-state="loading"]');
  await expect(organization).toContainText("Internet Society");
  await expect(pending).toBeVisible();

  answer_certificate();
  await expect(pending).toHaveCount(0);
  await expect(organization).toContainText("Internet Society");
  await wait_for_results(page);
});

test("reloads a brief, and searches another domain after an error", async ({
  page,
}) => {
  await page.goto("/en/");
  const search = page.locator('form input[type="q"]');
  await search.fill("not a domain");
  await search.press("Enter");
  await expect(page.getByTestId("header-domain")).toContainText(
    "Invalid domain name",
  );

  await search.fill(domain);
  await search.press("Enter");
  await expect(page.getByTestId("header-domain")).toContainText(domain);
  await wait_for_results(page);

  await page.getByRole("button", { name: i18n("Reload", "en") }).click();
  await expect(page.getByTestId("header-domain")).toContainText(domain);
  await wait_for_results(page);
  await expect(ready(page, "registration")).toContainText(
    i18n("Registered", "en"),
  );
});

test.describe("a domain protected with DNSSEC", () => {
  test.use({ variant: "dnssec" });

  test("shows the protection", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    await expect(ready(page, "dnssec")).toContainText(
      i18n("Protected with", "en"),
    );
  });
});

test.describe("a malicious domain", () => {
  test.use({ variant: "alerts" });

  test("shows the alerts", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);

    const banners = page.getByTestId("banner");
    await expect(banners.and(page.locator('[data-type="bad"]'))).toContainText(
      i18n("Known to be malicious", "en"),
    );
    await expect(banners).toContainText([
      i18n("Known to be malicious", "en"),
      i18n("Known to redirect to another domain", "en"),
    ]);
  });
});

test("shows one link over rows that failed the same way", async ({ page }) => {
  // Without the RDAP bootstrap, whois knows no source for .org.
  await page.route("https://data.iana.org/rdap/dns.json", (route) =>
    route.fulfill({ status: 500 }),
  );

  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);

  for (const testid of ["individual", "organization", "country"]) {
    await expect(
      page.getByTestId(testid).locator('[data-state="error"]'),
    ).toBeVisible();
  }
  // One over the owner's three rows, one over the registration.
  await expect(
    page.getByRole("link", { name: i18n("Feature not available", "en") }),
  ).toHaveCount(2);
});

// The row's text says the same: the icon is not a Tab stop, but screen
// readers still get its name.
test("explains a row's icon on hover, and to screen readers", async ({
  page,
}) => {
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const tip = page.getByTestId("tip");
  const icon = page
    .getByTestId("registration")
    .locator("[aria-describedby]")
    .first();

  await icon.hover();
  await expect(tip).toHaveText(i18n("Registration", "en"));
  await page.mouse.move(0, 0);
  await expect(tip).toBeHidden();

  await expect(icon).not.toHaveAttribute("tabindex");
  await expect(icon).toHaveAccessibleDescription(i18n("Registration", "en"));
});

test("explains DNSSEC in a popover", async ({ page }) => {
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);

  await page
    .getByTestId("dnssec")
    .getByRole("button", { name: "DNSSEC" })
    .first()
    .click();
  await expect(
    page.getByRole("dialog", { name: "DNSSEC" }).getByRole("link"),
  ).toHaveText(i18n("Learn more", "en"));
});
