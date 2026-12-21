import type { BrowserContext } from "@playwright/test";

// Playwright can't answer the browser's permission prompt, so the popup gets a
// stand-in for the permission and the history: `request` grants at once, as
// a user who accepts, and the history has one typed visit to `url`, `days`
// days before the frozen clock. The grant lasts for the tab, across reloads.
export async function fake_history(
  context: BrowserContext,
  url: string,
  days: number,
): Promise<void> {
  await context.addInitScript(
    ({ url, days }) => {
      if (location.protocol !== "chrome-extension:") return;
      const key = "fake-history-granted";
      const listeners = new Set<(changed: unknown) => void>();
      const granted = () => sessionStorage.getItem(key) !== null;
      const history = { permissions: ["history"] };

      // WXT's `browser` is the browser's own namespace when it has one.
      const api = (globalThis as { browser?: typeof chrome }).browser ?? chrome;
      Object.defineProperty(api, "permissions", {
        configurable: true,
        value: {
          contains: () => Promise.resolve(granted()),
          request: () => {
            sessionStorage.setItem(key, "");
            for (const listener of listeners) listener(history);
            return Promise.resolve(true);
          },
          onAdded: {
            addListener: (listener: (changed: unknown) => void) =>
              listeners.add(listener),
            removeListener: (listener: (changed: unknown) => void) =>
              listeners.delete(listener),
          },
          onRemoved: { addListener: () => {}, removeListener: () => {} },
        },
      });

      Object.defineProperty(api, "history", {
        configurable: true,
        get: () =>
          granted()
            ? {
                search: () => Promise.resolve([{ url }]),
                getVisits: () =>
                  Promise.resolve([
                    {
                      transition: "typed",
                      visitTime: Date.now() - days * 24 * 60 * 60 * 1000,
                    },
                  ]),
              }
            : undefined,
      });
    },
    { url, days },
  );
}
