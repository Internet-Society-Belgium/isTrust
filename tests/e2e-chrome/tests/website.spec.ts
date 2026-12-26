// The website (apps/website), offline: every service answers from
// scenarios/istrust.org.json. Texts are checked through @istrust/i18n, so the
// same assertions hold in every language.
import i18n, { translatedLangs } from "@istrust/i18n";
import type { Locator, Page } from "@playwright/test";
import {
  domain,
  expect,
  ready,
  test,
  wait_for_results,
} from "../fixtures/test";

// The tip on screen: every tip is in the page, hidden while closed.
const shown_tip = (page: Page) =>
  page.getByTestId("tip").filter({ visible: true });

// The DNSSEC word, a toggletip's button: the row's icon is an image.
const dnssec_word = (page: Page) =>
  page
    .getByTestId("dnssec")
    .getByRole("button", { name: "DNSSEC", exact: true });

// The owner's name in the `proxy` variants: a word with a tip.
const owner_word = (page: Page) =>
  page
    .getByTestId("organization")
    .getByRole("button", { name: /^Internet Society/ });

// Where it is on screen.
const box_of = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("It is not on screen");
  return box;
};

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

  await page.getByRole("button", { name: i18n("Refresh", "en") }).click();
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
    await expect(
      banners.and(page.locator('[data-type="negative"]')),
    ).toContainText(i18n("Known to be malicious", "en"));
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
  const tip = shown_tip(page);
  const icon = page.getByTestId("registration").getByRole("img").first();

  await icon.hover();
  await expect(tip).toHaveText(i18n("Registration", "en"));
  await page.mouse.move(0, 0);
  await expect(tip).toBeHidden();

  await expect(icon).not.toHaveAttribute("tabindex");
  await expect(icon).toHaveAccessibleName(i18n("Registration", "en"));
});

test("explains DNSSEC in a tip that keeps its link in reach", async ({
  page,
}) => {
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const word = dnssec_word(page);
  const tip = shown_tip(page);
  const text = i18n(
    "A security layer that stops attackers from redirecting you to a fake site",
    "en",
  );

  await word.hover();
  await expect(tip).toContainText(text);
  const link = tip.getByRole("link", {
    name: i18n("Learn more", "en"),
  });
  await expect(link).toHaveAttribute(
    "href",
    i18n("https://www.dnsbelgium.be/en/secure/dnssec", "en"),
  );

  // On its way to the link, diagonally across the gap: the tip stays.
  const box = await box_of(link);
  await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2, {
    steps: 10,
  });
  await expect(link).toBeVisible();

  // Off elsewhere: it goes.
  await page.mouse.move(0, 0, { steps: 5 });
  await expect(tip).toBeHidden();
});

test("Tab goes from DNSSEC into its tip's link, and on past it", async ({
  page,
}) => {
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const word = dnssec_word(page);
  const tip = shown_tip(page);
  const link = tip.getByRole("link", { name: i18n("Learn more", "en") });

  await word.focus();
  await expect(tip).toBeVisible();
  await expect(word).toHaveRole("button");
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();

  // Escape closes it and gives the focus back to the word; Enter opens and
  // closes it, as a toggle button.
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await expect(word).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(tip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(tip).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(tip).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();

  // On to the row's Sources button: its tip replaces the word's.
  await page.keyboard.press("Tab");
  await expect(tip).toHaveText(i18n("Sources", "en"));
  await expect(word).not.toBeFocused();
  await expect(page.getByTestId("tip").locator(":focus")).toHaveCount(0);
});

test("Enter on the DNSSEC tip's link follows it", async ({ page }) => {
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const word = dnssec_word(page);
  const link = shown_tip(page).getByRole("link", {
    name: i18n("Learn more", "en"),
  });

  await word.focus();
  await expect(link).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  // The link's click reaches the window: the browser would follow it. Stopped
  // there, as the page is offline.
  await page.evaluate(() => {
    window.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest("a") === null) return;
      document.body.dataset.followed = "";
      event.preventDefault();
    });
  });
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-followed");
  // The key was the link's, not the word's: the tip stays.
  await expect(link).toBeVisible();
});

test("a click opens and closes the DNSSEC tip, unless a hover opened it", async ({
  page,
  fake_clock,
}) => {
  await fake_clock();
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const word = dnssec_word(page);
  const tip = shown_tip(page);

  // A click, as a screen reader's activation, toggles it.
  await word.click();
  await expect(tip).toBeVisible();
  await expect(word).toHaveAttribute("aria-expanded", "true");
  await word.click();
  await expect(tip).toBeHidden();
  await expect(word).toHaveAttribute("aria-expanded", "false");

  // Opened by a hover, a click keeps it, even once the mouse is gone.
  await page.mouse.move(0, 0);
  await word.hover();
  await page.clock.runFor(1_000);
  await expect(tip).toBeVisible();
  await word.click();
  await expect(tip).toBeVisible();
  await page.mouse.move(0, 0, { steps: 5 });
  // Longer than the waits to hide.
  await page.clock.runFor(1_000);
  await expect(tip).toBeVisible();
});

test("a tip the keyboard opened stays while the mouse passes", async ({
  page,
  fake_clock,
}) => {
  await fake_clock();
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const word = dnssec_word(page);
  const tip = shown_tip(page);

  await word.focus();
  await expect(tip).toBeVisible();
  await word.hover();
  await page.mouse.move(0, 0, { steps: 5 });
  // Longer than the waits to hide.
  await page.clock.runFor(1_000);
  await expect(tip).toBeVisible();

  // Closed by the keyboard, a hover that passes by doesn't open it later.
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await word.hover();
  await page.mouse.move(0, 0);
  await page.clock.runFor(1_000);
  await expect(tip).toBeHidden();
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("a tapped tip stays until a tap elsewhere, or on it again", async ({
    page,
    fake_clock,
  }) => {
    await fake_clock();
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const tip = shown_tip(page);

    await page.getByTestId("registration").getByRole("img").first().tap();
    await expect(tip).toHaveText(i18n("Registration", "en"));

    await page.clock.runFor(10_000);
    await expect(tip).toBeVisible();
    await page.touchscreen.tap(2, 2);
    await expect(tip).toBeHidden();

    // A second tap on the icon closes it too.
    const icon = page.getByTestId("registration").getByRole("img").first();
    await icon.tap();
    await expect(tip).toBeVisible();
    await icon.tap();
    await expect(tip).toBeHidden();
  });
});

test("names the search buttons in their tips, none while disabled", async ({
  page,
  fake_clock,
}) => {
  await fake_clock();
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const tip = shown_tip(page);

  // One search so far: nothing to go back to.
  const previous = page.getByRole("button", { name: i18n("Previous", "en") });
  await expect(previous).toBeDisabled();
  await previous.hover({ force: true });
  // Well past the hover delay.
  await page.clock.runFor(2000);
  await expect(tip).toBeHidden();

  await page.getByRole("button", { name: i18n("Refresh", "en") }).hover();
  await expect(tip).toHaveText(i18n("Refresh", "en"));
});

test("names the Sources button in its tip, gone once it opens", async ({
  page,
}) => {
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const sources = page
    .getByTestId("registration")
    .getByRole("button", { name: i18n("Sources", "en") });

  await sources.hover();
  await expect(shown_tip(page)).toHaveText(i18n("Sources", "en"));

  await sources.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(shown_tip(page)).toBeHidden();
});

test("names each source link by its kind and address, its tip by its kind", async ({
  page,
}) => {
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const name = `${i18n("Website", "en")} · gandi.net`;
  const link = page.getByRole("link", { name });

  // The registrar's link is in the registration row's Sources popover.
  await page
    .getByTestId("registration")
    .getByRole("button", { name: i18n("Sources", "en") })
    .click();

  await expect(link).toHaveAttribute("href", "https://www.gandi.net/");
  await link.hover();
  await expect(shown_tip(page)).toHaveText(i18n("Website", "en"));

  // A press on the tip, drawn outside the popover, keeps the popover open.
  await shown_tip(page).click();
  await expect(link).toBeVisible();

  // Escape closes the innermost layer first: the tip, then the popover.
  await page.keyboard.press("Escape");
  await expect(shown_tip(page)).toBeHidden();
  await expect(link).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(link).toBeHidden();
});

test.describe("a clipped name with a tip", () => {
  test.use({ variant: "long_proxy", viewport: { width: 320, height: 900 } });

  test("is one Tab stop, whose arrow keys scroll the name", async ({
    page,
  }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const word = owner_word(page);
    const line = word.getByTestId("overflow");

    // The word is the Tab stop: the line in it is not a second one.
    await expect(line).toHaveAttribute("tabindex", "-1");
    await word.focus();
    await page.keyboard.press("ArrowRight");
    // One arrow key's step (`LINE_PX`).
    await expect.poll(() => line.evaluate((e) => e.scrollLeft)).toBe(40);
    await page.keyboard.press("Tab");
    await expect(line).not.toBeFocused();
    await expect(word).not.toBeFocused();
  });

  test("Enter closes its tip after a click on the name", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const word = owner_word(page);
    const tip = shown_tip(page);

    // The click rests the focus on the word, not on the line in it.
    await word.click();
    await expect(tip).toBeVisible();
    await expect(word).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(tip).toBeHidden();
    // Shift+Tab leaves the word.
    await page.keyboard.press("Shift+Tab");
    await expect(word).not.toBeFocused();
  });

  test("keeps its tip open while its slider is dragged", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const word = owner_word(page);
    const line = word.getByTestId("overflow");
    const tip = shown_tip(page);

    // A click opens it; the drag that follows ends in a click too, which is
    // no second click on the word.
    await word.click();
    await expect(tip).toBeVisible();
    // On the line, its slider shows.
    const slider = word.getByTestId("slider");
    await line.hover();
    await expect(slider).toHaveCSS("opacity", "1");
    const box = await box_of(slider);
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + 4, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, y, { steps: 4 });
    await page.mouse.up();
    expect(await line.evaluate((e) => e.scrollLeft)).toBeGreaterThan(0);
    await expect(tip).toBeVisible();
  });
});

test.describe("a word's tip outside an open popover", () => {
  test.use({ variant: "proxy" });

  test("leaves Escape to the popover", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const sources = page.getByRole("button", { name: i18n("Sources", "en") });
    // The last row's: its popover covers no word above it.
    await sources.last().click();
    const popover = page.getByRole("dialog");
    await expect(popover).toBeVisible();

    // The mouse rests on a word of another row: its tip opens.
    const word = owner_word(page);
    await word.hover();
    await expect(shown_tip(page)).toBeVisible();

    // The focus is on the popover's button: one Escape closes it, and the
    // tip.
    await page.keyboard.press("Escape");
    await expect(popover).toBeHidden();
    await expect(shown_tip(page)).toBeHidden();
  });
});

test("a flag in the Sources popover is a Tab stop that shows its country", async ({
  page,
}) => {
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  // The DNSSEC resolvers each have a country.
  await page
    .getByTestId("dnssec")
    .getByRole("button", { name: i18n("Sources", "en") })
    .first()
    .click();
  const flag = page.getByRole("dialog").getByTestId("tip-trigger").first();
  await expect(flag).toHaveAttribute("role", "img");

  // Tab goes from the Sources button into the popover, and reaches the flag,
  // which shows its name.
  // The flag comes within the first few Tab stops; 10 bounds the loop.
  for (let i = 0; i < 10; i++) {
    if (await flag.evaluate((e) => e === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(flag).toBeFocused();
  await expect(shown_tip(page)).toHaveAttribute(
    "id",
    (await flag.getAttribute("aria-labelledby")) ?? "",
  );
});

test.describe("a clipped line's slider", () => {
  test.use({ variant: "long_owner", viewport: { width: 320, height: 900 } });

  test("scrolls like a scrollbar", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    // The owner's line, and its slider.
    const organization = page.getByTestId("organization");
    const line = organization.getByTestId("overflow").first();
    const slider = organization.getByTestId("slider").first();
    const scroll = () => line.evaluate((e) => e.scrollLeft);
    const to = (x: number) =>
      line.evaluate((e, x) => {
        e.scrollLeft = x;
      }, x);
    const max = await line.evaluate((e) => e.scrollWidth - e.clientWidth);

    await line.scrollIntoViewIfNeeded();
    const text = await box_of(line);
    await page.mouse.move(text.x + 4, text.y + 4);
    await expect(slider).toHaveCSS("opacity", "1");
    const bar = await box_of(slider);
    const y = bar.y + bar.height / 2;
    const thumb = await slider
      .getByTestId("thumb")
      .evaluate((e) => e.getBoundingClientRect().width);

    // A click on the text doesn't scroll it.
    await page.mouse.click(text.x + text.width - 4, text.y + 4);
    expect(await scroll()).toBe(0);

    // A click on the track scrolls a page toward it, as a scrollbar's.
    const view = await line.evaluate((e) => e.clientWidth);
    await page.mouse.click(bar.x + bar.width / 2, y);
    await expect.poll(scroll).toBe(Math.min(view, max));

    // With Alt, it puts the thumb's middle under the pointer.
    await to(0);
    await page.keyboard.down("Alt");
    await page.mouse.click(bar.x + bar.width / 2, y);
    await page.keyboard.up("Alt");
    expect(await scroll()).toBeCloseTo(max / 2, -1);

    // The thumb follows the pointer that drags it.
    await to(0);
    await page.mouse.move(bar.x + 4, y);
    await page.mouse.down();
    await page.mouse.move(bar.x + 4 + bar.width / 4, y, { steps: 4 });
    await page.mouse.up();
    expect(await scroll()).toBeCloseTo(
      ((bar.width / 4) * max) / (bar.width - thumb),
      -1,
    );

    // A wheel scrolls the page, not the line; a sideways wheel (or a
    // trackpad's swipe) scrolls the line, as any scrolled box.
    await to(0);
    await page.mouse.wheel(0, 40);
    await line.scrollIntoViewIfNeeded();
    const again = await box_of(line);
    await page.mouse.move(again.x + 4, again.y + 4);
    await page.mouse.wheel(40, 0);
    await expect.poll(scroll).toBe(40);

    // Over the slider too, which sits beside the line.
    await to(0);
    await page.mouse.move(again.x + 4, again.y + again.height + 1);
    await page.mouse.wheel(40, 0);
    await expect.poll(scroll).toBe(40);
  });
});

test.describe("a popover with less room than it needs", () => {
  // The window is shorter than the popover: it clips on either side.
  test.use({ viewport: { width: 320, height: 100 } });

  test("keeps where it was scrolled to", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const sources = page
      .getByTestId("dnssec")
      .getByRole("button", { name: i18n("Sources", "en") })
      .first();
    await sources.evaluate((e) => {
      e.scrollIntoView({ block: "center" });
    });
    await sources.click();
    const popover = page.getByRole("dialog");
    await expect(popover).toBeVisible();
    // Clipped: it scrolls.
    expect(await popover.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(
      true,
    );

    await popover.hover();
    await page.mouse.wheel(0, 40);
    await expect
      .poll(() => popover.evaluate((e) => e.scrollTop))
      .toBeGreaterThan(0);
    // Still there once the scroll has settled.
    await page.waitForTimeout(200);
    expect(await popover.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
  });
});
