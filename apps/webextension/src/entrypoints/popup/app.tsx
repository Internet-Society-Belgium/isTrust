// https://github.com/PeculiarVentures/x509#%EF%B8%8F-reflect-polyfill-required
import "reflect-metadata";
import i18n from "@istrust/i18n";
import {
  Brief,
  BriefDebug,
  createBrief,
  type Cache,
} from "@istrust/ui/brief/index";
import { FooterWebsiteAvailability } from "@istrust/ui/kit/footer/index";
import { HeaderLogo } from "@istrust/ui/kit/header/index";
import { Issue } from "@istrust/ui/kit/issue/index";
import { browser } from "#imports";
import { createSignal, ErrorBoundary, onMount, Show } from "solid-js";
import { get_visits } from "./history";

async function get_tab() {
  const tabs = await browser.tabs.query({
    active: true,
    currentWindow: true,
  });

  return tabs.at(0);
}

export async function get_active_tab() {
  let tab = await get_tab();

  while (tab === undefined) {
    tab = await get_tab();
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return tab;
}

const cache: Cache = {
  set: async (key: string, value: string) => {
    return new Promise<void>((resolve) => {
      localStorage.setItem(key, value);
      resolve();
    });
  },
  get: async (key: string) => {
    return new Promise<string | undefined>((resolve) => {
      const item = localStorage.getItem(key);
      if (item === null) {
        resolve(undefined);
      } else {
        resolve(item);
      }
    });
  },
  clear: async (prefix: string) => {
    return new Promise<void>((resolve) => {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key === null) continue;

        if (key.startsWith(prefix)) {
          localStorage.removeItem(key);
        }
      }

      resolve();
    });
  },
};

export function App() {
  const [searchQuery, setSearchQuery] = createSignal<string>();

  const [mode, setMode] = createSignal<"attached" | "detached">();
  const [os, setOs] = createSignal<string>();
  const [lang, setLang] = createSignal<string>("en");
  const [debug, setDebug] = createSignal<boolean>(false);

  const base = "https://istrust.org/";

  onMount(() => {
    setLang(navigator.language);

    const urlSearchParams = new URLSearchParams(window.location.search);

    const paramQuery = urlSearchParams.get("q");
    if (paramQuery !== null) {
      setMode("detached");
      setSearchQuery(paramQuery);

      if (urlSearchParams.get("debug") !== null) {
        setDebug(true);
      }
    } else {
      get_active_tab()
        .then((tab) => {
          if (tab.url !== undefined) {
            setMode("attached");
            try {
              setSearchQuery(new URL(tab.url).hostname);
            } catch {
              setSearchQuery(tab.url);
            }
          }
        })
        .catch(console.error);
    }

    browser.runtime
      .getPlatformInfo()
      .then(({ os }) => {
        setOs(os);
      })
      .catch(() => {});
  });

  const brief = createBrief(searchQuery, {
    get lang() {
      return lang();
    },
    base,
    cache,
    canBypassCORS: true,
    // Safari has no `history` permission and Firefox on Android no history API.
    visits: "history" in browser ? get_visits : undefined,
  });

  return (
    <div
      class={
        mode() === "detached" ||
        (import.meta.env.BROWSER === "firefox" && os() === "android") ||
        import.meta.env.BROWSER === "safari-ios"
          ? "bg-background flex min-h-screen flex-col items-center justify-center gap-4"
          : undefined
      }
    >
      {mode() === "detached" ||
      (import.meta.env.BROWSER === "firefox" && os() === "android") ? (
        <HeaderLogo />
      ) : (
        <></>
      )}

      <div
        class={`${mode() === "detached" || (import.meta.env.BROWSER === "firefox" && os() === "android") || import.meta.env.BROWSER === "safari-ios" ? "ring-border rounded-lg ring-1" + " " : ""}bg-container xs:w-sm flex w-xs flex-col p-4`}
      >
        <div class="relative flex flex-col">
          <ErrorBoundary
            fallback={(error: Error) => (
              <Issue base={base} lang={lang()} error={error} />
            )}
          >
            <Brief
              brief={brief}
              visitsUnavailable={
                import.meta.env.BROWSER.startsWith("safari")
                  ? i18n("Not available in Safari", lang())
                  : i18n("Not available in Firefox on Android", lang())
              }
            >
              <FooterWebsiteAvailability
                base={base}
                lang={lang()}
                query={searchQuery()}
              />

              <Show when={debug()}>
                <BriefDebug brief={brief} />
              </Show>
            </Brief>
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}
