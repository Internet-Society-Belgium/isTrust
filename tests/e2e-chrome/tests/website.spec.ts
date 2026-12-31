import { domain, expect, ready, test, wait_for_results } from "@/fixtures/test";
import i18n, { translatedLangs } from "@istrust/i18n";
import type { Locator, Page } from "@playwright/test";

// The slider's `LINE_PX`: the arrow keys scroll a clipped line by this much in every browser.
const ARROW_STEP_PX = 40;

const shown_tip = (page: Page) =>
  page.getByTestId("tip").filter({ visible: true });

// A term is a Tab stop named by its text.
const term = (page: Page, item: string, text: string | RegExp) =>
  page.getByTestId(item).getByTestId("tip-trigger").filter({ hasText: text });

const dnssec_word = (page: Page) => term(page, "dnssec", /^DNSSEC$/);

const sources_of = (page: Page, item: string) =>
  page.getByTestId(item).getByRole("button", { name: i18n("Sources", "en") });

const owner_word = (page: Page) =>
  term(page, "organization", /^Internet Society/);

const box_of = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("It is not on screen");
  return box;
};

const tab_to = async (page: Page, locator: Locator, key: string) => {
  const focused = () => locator.evaluate((e) => e === document.activeElement);
  for (let presses = 0; !(await focused()); presses++) {
    if (presses === 20) throw new Error(`${key} never reaches it`);
    await page.keyboard.press(key);
  }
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
  await expect(
    page.getByRole("link", { name: i18n("Feature not available", "en") }),
  ).toHaveCount(2);
});

test("explains a row's icon on hover, and to screen readers", async ({
  page,
  fake_clock,
}) => {
  await fake_clock();
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const tip = shown_tip(page);
  const icon = page.getByTestId("registration").getByRole("img").first();

  await icon.hover();
  await page.clock.runFor(1_000);
  await expect(tip).toHaveText(i18n("Registration", "en"));
  await page.mouse.move(0, 0);
  await page.clock.runFor(1_000);
  await expect(tip).toBeHidden();

  await expect(icon).not.toHaveAttribute("tabindex");
  await expect(icon).toHaveAccessibleName(i18n("Registration", "en"));
});

test("explains DNSSEC in a tip that keeps its link in reach", async ({
  page,
  fake_clock,
}) => {
  await fake_clock();
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const word = dnssec_word(page);
  const tip = shown_tip(page);
  const text = i18n(
    "A security layer that stops attackers from redirecting you to a fake site",
    "en",
  );

  await word.hover();
  await page.clock.runFor(1_000);
  await expect(tip).toContainText(text);
  const link = tip.getByRole("link", {
    name: i18n("Learn more", "en"),
  });
  await expect(link).toHaveAttribute(
    "href",
    i18n("https://www.dnsbelgium.be/en/secure/dnssec", "en"),
  );

  const box = await box_of(link);
  await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2, {
    steps: 10,
  });
  await expect(link).toBeVisible();

  await page.mouse.move(0, 0, { steps: 5 });
  await page.clock.runFor(1_000);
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
  await expect(word).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await expect(word).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(word).toBeFocused();
  await expect(tip).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(tip).toBeHidden();
  await expect(page.locator(":focus")).toHaveAccessibleName(
    i18n("Sources", "en"),
  );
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
  // Stopped at the window: the page is offline, so the link can't be followed.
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
  await expect(link).toBeVisible();
});

test("a click shows the DNSSEC tip and never hides it", async ({
  page,
  fake_clock,
}) => {
  await fake_clock();
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const word = dnssec_word(page);
  const tip = shown_tip(page);

  await word.click();
  await expect(tip).toBeVisible();
  await word.click();
  await expect(tip).toBeVisible();
  await page.mouse.move(0, 0, { steps: 5 });
  await page.clock.runFor(1_000);
  await expect(tip).toBeVisible();
  await page.mouse.click(2, 2);
  await expect(tip).toBeHidden();

  await word.hover();
  await page.clock.runFor(1_000);
  await expect(tip).toBeVisible();
  await word.click();
  await page.mouse.move(0, 0, { steps: 5 });
  await page.clock.runFor(1_000);
  await expect(tip).toBeHidden();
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
  await page.clock.runFor(1_000);
  await expect(tip).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await word.hover();
  await page.mouse.move(0, 0);
  await page.clock.runFor(1_000);
  await expect(tip).toBeHidden();
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("a tapped tip stays until a tap elsewhere", async ({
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

    const icon = page.getByTestId("registration").getByRole("img").first();
    await icon.tap();
    await expect(tip).toBeVisible();
    await icon.tap();
    await expect(tip).toBeVisible();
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

  const previous = page.getByRole("button", { name: i18n("Previous", "en") });
  await expect(previous).toBeDisabled();
  await previous.hover({ force: true });
  await page.clock.runFor(2000);
  await expect(tip).toBeHidden();

  await page.getByRole("button", { name: i18n("Refresh", "en") }).hover();
  await page.clock.runFor(1_000);
  await expect(tip).toHaveText(i18n("Refresh", "en"));
});

test("names the Sources button for screen readers, with no tip", async ({
  page,
  fake_clock,
}) => {
  await fake_clock();
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const sources = sources_of(page, "registration");

  await sources.hover();
  await page.clock.runFor(1_000);
  await expect(sources).toHaveAccessibleName(i18n("Sources", "en"));
  await expect(shown_tip(page)).toBeHidden();
});

test("names each source link by its kind and address, its tip by its kind", async ({
  page,
  fake_clock,
}) => {
  await fake_clock();
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  const name = `${i18n("Website", "en")} · gandi.net`;
  const link = page.getByRole("link", { name });

  await sources_of(page, "registration").click();

  await expect(link).toHaveAttribute("href", "https://www.gandi.net/");
  await link.hover();
  await page.clock.runFor(1_000);
  await expect(shown_tip(page)).toHaveText(i18n("Website", "en"));

  await shown_tip(page).click();
  await expect(link).toBeVisible();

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

    await expect(line).toHaveAttribute("tabindex", "-1");
    await word.focus();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => line.evaluate((e) => e.scrollLeft))
      .toBe(ARROW_STEP_PX);
    await page.keyboard.press("Tab");
    await expect(line).not.toBeFocused();
    await expect(word).not.toBeFocused();
  });

  test("Escape closes its tip after a click on the name", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const word = owner_word(page);
    const tip = shown_tip(page);

    await word.click();
    await expect(tip).toBeVisible();
    await expect(word).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
    await page.keyboard.press("Shift+Tab");
    await expect(word).not.toBeFocused();
  });

  test("keeps its tip open while its slider is dragged", async ({ page }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const word = owner_word(page);
    const line = word.getByTestId("overflow");
    const tip = shown_tip(page);

    await word.click();
    await expect(tip).toBeVisible();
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

  test.beforeEach(async ({ page, fake_clock }) => {
    await fake_clock();
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const sources = page.getByRole("button", { name: i18n("Sources", "en") });
    // The last row's: its popover covers no word above it.
    await sources.last().click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("leaves Escape to the popover", async ({ page }) => {
    const popover = page.getByRole("dialog");
    await owner_word(page).hover();
    await page.clock.runFor(1_000);
    await expect(shown_tip(page)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(popover).toBeHidden();
    await expect(shown_tip(page)).toBeHidden();
  });

  test("closes before the popover, with the focus on its word", async ({
    page,
  }) => {
    const popover = page.getByRole("dialog");
    await tab_to(page, owner_word(page), "Shift+Tab");
    await expect(shown_tip(page)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(shown_tip(page)).toBeHidden();
    await expect(popover).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(popover).toBeHidden();
  });
});

test("a flag in the Sources popover is a Tab stop that shows its country", async ({
  page,
}) => {
  await page.goto(`/en/#${domain}`);
  await wait_for_results(page);
  await sources_of(page, "dnssec").first().click();
  const flag = page.getByRole("dialog").getByTestId("tip-trigger").first();
  await expect(flag).toHaveAttribute("role", "img");

  await tab_to(page, flag, "Tab");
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

    await page.mouse.click(text.x + text.width - 4, text.y + 4);
    expect(await scroll()).toBe(0);

    const view = await line.evaluate((e) => e.clientWidth);
    await page.mouse.click(bar.x + bar.width / 2, y);
    await expect.poll(scroll).toBe(Math.min(view, max));

    await to(0);
    await page.keyboard.down("Alt");
    await page.mouse.click(bar.x + bar.width / 2, y);
    await page.keyboard.up("Alt");
    expect(await scroll()).toBeCloseTo(max / 2, -1);

    await to(0);
    await page.mouse.move(bar.x + 4, y);
    await page.mouse.down();
    await page.mouse.move(bar.x + 4 + bar.width / 4, y, { steps: 4 });
    await page.mouse.up();
    expect(await scroll()).toBeCloseTo(
      ((bar.width / 4) * max) / (bar.width - thumb),
      -1,
    );

    await to(0);
    await page.mouse.move(text.x + 4, text.y + 4);
    await page.mouse.wheel(40, 0);
    await expect.poll(scroll).toBe(40);

    await to(0);
    await page.mouse.wheel(0, 40);
    await expect.poll(scroll).toBe(40);

    await to(max);
    const page_at = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 40);
    // A later wheel the line takes: the one at its end was handled too.
    await page.mouse.wheel(-40, 0);
    await expect.poll(scroll).toBe(max - 40);
    expect(await page.evaluate(() => window.scrollY)).toBe(page_at);
  });
});

test.describe("a popover with less room than it needs", () => {
  test.use({ viewport: { width: 320, height: 100 } });

  test("keeps where it was scrolled to", async ({ page, fake_clock }) => {
    await fake_clock();
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const sources = sources_of(page, "dnssec").first();
    await sources.evaluate((e) => {
      e.scrollIntoView({ block: "center" });
    });
    await sources.click();
    const popover = page.getByRole("dialog");
    await expect(popover).toBeVisible();
    expect(await popover.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(
      true,
    );

    await popover.hover();
    await page.mouse.wheel(0, 40);
    await expect
      .poll(() => popover.evaluate((e) => e.scrollTop))
      .toBeGreaterThan(0);
    await page.clock.runFor(200);
    expect(await popover.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
  });
});

// Older browsers have no Popover API (ADR-0008).
test.describe("without popovers", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      for (const name of ["showPopover", "hidePopover", "togglePopover"])
        Reflect.deleteProperty(HTMLElement.prototype, name);
    });
  });

  const on_top = (locator: Locator) =>
    locator.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const top = document.elementFromPoint(
        box.x + box.width / 2,
        box.y + box.height / 2,
      );
      return top !== null && element.contains(top);
    });

  test("a tip shows beside its word, over the page, and goes", async ({
    page,
  }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    expect(
      await page.evaluate(() => "showPopover" in HTMLElement.prototype),
    ).toBe(false);
    const tip = shown_tip(page);
    await expect(tip).toHaveCount(0);

    const icon = page.getByTestId("registration").getByRole("img").first();
    await icon.hover();
    await expect(tip).toHaveText(i18n("Registration", "en"));
    expect(await on_top(tip)).toBe(true);
    const from = await box_of(icon);
    const at = await box_of(tip);
    expect(
      Math.min(
        Math.abs(at.y + at.height - from.y),
        Math.abs(at.y - (from.y + from.height)),
      ),
    ).toBeLessThan(16);

    await page.mouse.move(0, 0);
    await expect(tip).toBeHidden();
  });

  test("a popover opens by its button, its tip over it, and Escape closes them", async ({
    page,
  }) => {
    await page.goto(`/en/#${domain}`);
    await wait_for_results(page);
    const sources = page
      .getByTestId("registration")
      .getByRole("button", { name: i18n("Sources", "en") });
    const popover = page.getByRole("dialog");
    await expect(popover).toBeHidden();

    await sources.click();
    await expect(popover).toBeVisible();
    expect(await on_top(popover)).toBe(true);
    const from = await box_of(sources);
    const at = await box_of(popover);
    expect(
      Math.min(
        Math.abs(at.y - (from.y + from.height)),
        Math.abs(at.y + at.height - from.y),
      ),
    ).toBeLessThan(24);

    const link = popover.getByRole("link", {
      name: `${i18n("Website", "en")} · gandi.net`,
    });
    await link.hover();
    await expect(shown_tip(page)).toHaveText(i18n("Website", "en"));
    expect(await on_top(shown_tip(page))).toBe(true);

    await page.keyboard.press("Escape");
    await expect(shown_tip(page)).toBeHidden();
    await expect(popover).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(popover).toBeHidden();
  });
});
