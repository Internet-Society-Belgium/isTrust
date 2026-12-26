// https://github.com/PeculiarVentures/x509#%EF%B8%8F-reflect-polyfill-required
import "reflect-metadata";
import {
  Brief,
  BriefDebug,
  createBrief,
  local_storage_cache,
} from "@istrust/ui/brief/index";
import { FooterWebsiteAvailability } from "@istrust/ui/components/footer/index";
import { HeaderLogo } from "@istrust/ui/components/header/index";
import { Issue } from "@istrust/ui/components/issue/index";
import { browser } from "#imports";
import { createSignal, ErrorBoundary, onMount, Show } from "solid-js";
import { visits } from "./history";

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

export function App() {
  const [searchQuery, setSearchQuery] = createSignal<string>();

  const [mode, setMode] = createSignal<"attached" | "detached">();
  const [os, setOs] = createSignal<string>();
  // The popup runs only in the browser: its language is known from the start.
  const lang = navigator.language;
  const [debug, setDebug] = createSignal<boolean>(false);

  const base = "https://istrust.org/";
  const app = { name: "extension", build: import.meta.env.BROWSER } as const;

  onMount(() => {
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
    lang,
    app,
    cache: local_storage_cache,
    canBypassCORS: true,
    visits: visits(lang),
  });

  const full_page = () =>
    mode() === "detached" ||
    (import.meta.env.BROWSER === "firefox" && os() === "android");
  // Shown in a page or a sheet, not a popup: the brief sits in a framed card.
  const framed = () => full_page() || import.meta.env.BROWSER === "safari-ios";

  return (
    <div
      class={
        framed()
          ? "bg-background flex min-h-screen flex-col items-center justify-center gap-4"
          : undefined
      }
    >
      {full_page() ? <HeaderLogo /> : <></>}

      <div
        class={`bg-container xs:w-sm flex w-xs flex-col p-4 ${framed() ? "ring-border rounded-lg ring-1" : ""}`}
      >
        <div class="relative flex flex-col">
          <ErrorBoundary
            fallback={(error: Error) => {
              console.error(error);
              return <Issue app={app} lang={lang} error={error} />;
            }}
          >
            <Brief brief={brief}>
              <FooterWebsiteAvailability
                base={base}
                lang={lang}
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
