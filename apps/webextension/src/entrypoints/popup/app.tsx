// https://github.com/PeculiarVentures/x509#%EF%B8%8F-reflect-polyfill-required
import "reflect-metadata";
import {
  Brief,
  BriefDebug,
  createBrief,
  local_storage_cache,
} from "@istrust/ui/brief";
import { FooterWebsiteAvailability } from "@istrust/ui/shell/footer";
import { HeaderLogo } from "@istrust/ui/shell/header";
import { Issue } from "@istrust/ui/shell/issue";
import { browser } from "#imports";
import {
  createEffect,
  createSignal,
  ErrorBoundary,
  onMount,
  Show,
} from "solid-js";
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
  });

  const brief = createBrief(searchQuery, {
    lang,
    app,
    cache: local_storage_cache,
    canBypassCORS: true,
    visits: visits(lang),
  });

  // Known before the first paint: `getPlatformInfo` answers after it.
  const android =
    import.meta.env.BROWSER === "firefox" &&
    navigator.userAgent.includes("Android");
  const full_page = () => mode() === "detached" || android;
  const framed = () => full_page() || import.meta.env.BROWSER === "safari-ios";

  // The page's background fills the scrollbar's reserved space; both edges keep a framed card centred.
  createEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("bg-background", framed());
    html.classList.toggle("bg-container", !framed());
    html.style.scrollbarGutter = framed() ? "stable both-edges" : "stable";
  });

  return (
    <div
      class={
        framed()
          ? "flex min-h-screen flex-col items-center justify-center gap-4"
          : undefined
      }
    >
      {full_page() ? <HeaderLogo /> : <></>}

      <div
        class={`flex w-xs flex-col bg-container p-4 xs:w-sm ${framed() ? "rounded-lg ring ring-border edge-forced" : ""}`}
      >
        <div class="relative flex flex-col">
          <ErrorBoundary
            fallback={(error: Error) => {
              console.error(error);
              return (
                <div class="relative h-8 p-1">
                  <Issue app={app} lang={lang} error={error} />
                </div>
              );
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
