// The website (apps/website), offline: every service answers from
// scenarios/istrust.org.json. Texts are checked through @istrust/i18n, so the
// same assertions hold in every language.
import i18n, { translatedLangs } from "@istrust/i18n";
import type { Page } from "@playwright/test";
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
  await expect(
    organization.getByTitle(i18n("Checking verification", "en")),
  ).toBeVisible();

  answer_certificate();
  await expect(pending).toHaveCount(0);
  await expect(organization).toContainText("Internet Society");
  await expect(
    organization.getByTitle(i18n("Checking verification", "en")),
  ).toHaveCount(0);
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

  await page.getByTitle(i18n("Reload", "en")).click();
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

const organization_verified = i18n("Organization verified", "en");

// Holds whois (RDAP) until `release` is called.
async function hold_whois(page: Page) {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/rdap/, async (route) => {
    await held;
    await route.fallback();
  });
  return release;
}

test.describe("a domain whose owner a CA verified", () => {
  test.use({ variant: "verified" });

  test("shows the owner as verified", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);

    const organization = ready(page, "organization");
    await expect(organization).toContainText("Internet Society");
    await expect(
      organization.getByTitle(i18n("Verified", "en"), { exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("banner")).toContainText([
      organization_verified,
    ]);

    // Its sources: the CA under "Verified by", with its certificate's day.
    await organization
      .getByTitle(i18n("Verified", "en"), { exact: true })
      .click();
    const sources = page.getByRole("dialog");
    await expect(sources).toContainText(i18n("Verified by", "en"));
    await expect(sources).toContainText(
      i18n("Issued #", "en", ["Oct 2, 2026"]),
    );
  });
  test("waits for the registration date before showing it verified", async ({
    page,
  }) => {
    const release = await hold_whois(page);
    await page.goto(`/en/#${domain}`);

    const organization = ready(page, "organization");
    await expect(organization).toContainText("Internet Society");
    await expect(
      organization.getByTitle(i18n("Checking verification", "en")),
    ).toBeVisible();
    await expect(
      page.getByTestId("banner").filter({ hasText: organization_verified }),
    ).toHaveCount(0);

    release();
    await wait_for_results(page);
    await expect(
      organization.getByTitle(i18n("Verified", "en"), { exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId("banner")).toContainText([
      organization_verified,
    ]);
  });

  test("keeps the owner verified during a reload", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const banner = page
      .getByTestId("banner")
      .filter({ hasText: organization_verified });
    await expect(banner).toBeVisible();

    const release = await hold_whois(page);
    await page.getByTitle(i18n("Reload", "en")).click();
    await expect(
      ready(page, "registration").locator('[data-state="loading"]'),
    ).toBeVisible();
    await expect(banner).toBeVisible();
    await expect(
      ready(page, "organization").getByTitle(i18n("Verified", "en"), {
        exact: true,
      }),
    ).toBeVisible();

    release();
    await wait_for_results(page);
    await expect(banner).toBeVisible();
  });
});

test.describe("a domain whose owner a CA verified, without a registration date", () => {
  test.use({ variant: "undated" });

  test("keeps the owner verified during a reload", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const banner = page
      .getByTestId("banner")
      .filter({ hasText: organization_verified });
    const badge = ready(page, "organization").getByTitle(
      i18n("Verified", "en"),
      { exact: true },
    );
    await expect(banner).toBeVisible();
    await expect(badge).toBeVisible();

    // Whois runs again: with no date to keep, the verification still counts.
    const release = await hold_whois(page);
    await page.getByTitle(i18n("Reload", "en")).click();
    await expect(
      page.getByTestId("registration").locator('[data-state="loading"]'),
    ).toBeVisible();
    await expect(banner).toBeVisible();
    await expect(badge).toBeVisible();

    release();
    await wait_for_results(page);
    await expect(banner).toBeVisible();
  });
});

test.describe("a domain registered again after a CA verified its owner", () => {
  test.use({ variant: "reregistered" });

  test("shows the owner's verification as outdated", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);

    const outdated = i18n("Verified before the current registration", "en");
    const organization = ready(page, "organization");
    // The value stays, with the alert on hover and the info icon.
    await expect(
      organization.locator(`div[title="${outdated}"]`),
    ).toContainText("Internet Society");
    await expect(
      organization.locator(`span[title="${outdated}"]`),
    ).toBeVisible();
    await expect(
      organization.getByTitle(i18n("Verified", "en"), { exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("banner").filter({ hasText: organization_verified }),
    ).toHaveCount(0);
  });
});
