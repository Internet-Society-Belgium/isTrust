// https://github.com/PeculiarVentures/x509#%EF%B8%8F-reflect-polyfill-required
import "reflect-metadata";
import {
  Brief,
  BriefDebug,
  createBrief,
  local_storage_cache,
  type UnavailableError,
  type VisitReader,
} from "@istrust/ui/brief/index";
import { FooterWebsiteAvailability } from "@istrust/ui/kit/footer/index";
import { HeaderLogo } from "@istrust/ui/kit/header/index";
import { Issue } from "@istrust/ui/kit/issue/index";
import { browser, type Browser } from "#imports";
import {
  createResource,
  createSignal,
  ErrorBoundary,
  onCleanup,
  onMount,
  Show,
  type Accessor,
} from "solid-js";
import { history_access } from "./history";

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

  // Whether the browser lets isTrust read the history is known before the
  // brief starts: its sections depend on it.
  const [visits_or_reason] = createResource(() => history_access(lang));

  // Granted from the button or revoked in the browser's settings: open the
  // popup again, so the Visit section reads the history or offers it.
  const reopen = (changed: Browser.permissions.Permissions) => {
    if (changed.permissions?.includes("history") === true) {
      window.location.reload();
    }
  };
  browser.permissions.onAdded.addListener(reopen);
  browser.permissions.onRemoved.addListener(reopen);
  onCleanup(() => {
    browser.permissions.onAdded.removeListener(reopen);
    browser.permissions.onRemoved.removeListener(reopen);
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
              <Issue base={base} lang={lang} error={error} />
            )}
          >
            <Show when={visits_or_reason()}>
              {(visits) => (
                <PopupBrief
                  base={base}
                  lang={lang}
                  query={searchQuery}
                  visits={visits()}
                  debug={debug()}
                />
              )}
            </Show>
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}

function PopupBrief(props: {
  base: string;
  lang: string;
  query: Accessor<string | undefined>;
  visits: VisitReader | UnavailableError;
  debug: boolean;
}) {
  // The popup's language, base and history access are fixed once it opens.
  /* eslint-disable solid/reactivity */
  const brief = createBrief(props.query, {
    lang: props.lang,
    base: props.base,
    cache: local_storage_cache,
    canBypassCORS: true,
    visits: props.visits,
  });
  /* eslint-enable solid/reactivity */

  return (
    <Brief brief={brief}>
      <FooterWebsiteAvailability
        base={props.base}
        lang={props.lang}
        query={props.query()}
      />

      <Show when={props.debug}>
        <BriefDebug brief={brief} />
      </Show>
    </Brief>
  );
}
