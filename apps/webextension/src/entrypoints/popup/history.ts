import i18n from "@istrust/i18n";
import {
  unavailable_error,
  type UnavailableError,
  type VisitReader,
} from "@istrust/ui/brief/index";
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

const BROWSERS: Partial<Record<string, string>> = {
  firefox: "Firefox",
  edge: "Microsoft Edge",
  "safari-macos": "Safari",
  "safari-ios": "Safari",
};

export const visit_reader: VisitReader = {
  browser: BROWSERS[import.meta.env.BROWSER] ?? "Google Chrome",
  read,
};

export const history_permission = { permissions: ["history" as const] };

// The visit reader once the user has let isTrust read the history, an offer
// to let it before, or why it can't. History is an optional permission:
// installing isTrust doesn't ask for it (ADR-0004).
export async function history_access(
  lang: string,
): Promise<VisitReader | UnavailableError> {
  const unshared = unavailable_error(
    i18n("Browser doesn't share history", lang),
  );

  try {
    // The manifest offers history where the browser has a history API
    // (wxt.config.ts): not Safari. Firefox on Android has none either.
    const { optional_permissions = [] } = browser.runtime.getManifest();
    if (!optional_permissions.includes("history")) return unshared;
    const { os } = await browser.runtime.getPlatformInfo();
    if (os === "android") return unshared;

    if (await browser.permissions.contains(history_permission)) {
      return visit_reader;
    }
  } catch (error) {
    // Only the Visit section goes without: the rest of the brief runs.
    console.error(error);
    return unshared;
  }

  return unavailable_error(i18n("Allow access to history", lang), {
    // Called right in the click: the browser asks only from a user action.
    // The popup hears the answer from `permissions.onAdded` (app.tsx).
    action: () => {
      browser.permissions.request(history_permission).catch(console.error);
    },
  });
}
