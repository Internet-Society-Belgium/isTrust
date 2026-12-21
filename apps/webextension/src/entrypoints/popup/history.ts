/* global navigator */
import i18n from "@istrust/i18n";
import { browser_name, type VisitReader } from "@istrust/ui/brief/index";
import { browser } from "#imports";

// Reads the visits to a domain from the browser history.
async function read(domain: string) {
  const historyItems = await browser.history.search({
    text: domain,
    startTime: 0,
    maxResults: 1000000000,
  });

  const visits = [];

  for (const historyItem of historyItems) {
    const pageUrl = historyItem.url;
    if (pageUrl === undefined) continue;

    const pageDomain = new URL(pageUrl).hostname;
    if (!(pageDomain === domain || pageDomain.endsWith(`.${domain}`))) continue;

    const visitItems = await browser.history.getVisits({ url: pageUrl });
    for (const visitItem of visitItems) {
      // https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/history/TransitionType
      if (
        visitItem.transition === "link" ||
        visitItem.transition === "typed" ||
        visitItem.transition === "auto_bookmark" ||
        visitItem.transition === "generated" ||
        visitItem.transition === "keyword" ||
        visitItem.transition === "keyword_generated"
      ) {
        if (visitItem.visitTime === undefined) continue;

        const visit = new Date(visitItem.visitTime);

        visits.push(visit.toISOString());
      }
    }
  }

  return visits;
}

// The visits' source: this browser, named where it can be told.
export const visit_reader = (lang: string): VisitReader => ({
  browser:
    browser_name(
      import.meta.env.BROWSER,
      // `userAgentData` is Chromium's only, and not yet in TypeScript's types.
      (navigator as { userAgentData?: { brands: { brand: string }[] } })
        .userAgentData?.brands,
      "brave" in navigator,
    ) ?? i18n("This browser", lang),
  read,
});
