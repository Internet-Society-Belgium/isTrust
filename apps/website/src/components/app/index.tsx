// https://github.com/PeculiarVentures/x509#%EF%B8%8F-reflect-polyfill-required
import "reflect-metadata";
import i18n from "@istrust/i18n";
import {
  Brief,
  BriefDebug,
  createBrief,
  local_storage_cache,
  unavailable_error,
} from "@istrust/ui/brief/index";
import { Issue } from "@istrust/ui/components/issue/index";
import { SearchBar } from "@istrust/ui/components/search/index";
import {
  createSignal,
  ErrorBoundary,
  onCleanup,
  onMount,
  resetErrorBoundaries,
  Show,
} from "solid-js";

// The search text in the URL hash, decoded so it matches what was searched.
function hashSearch(): string {
  const hash = window.location.hash.replace(/^#/, "").trim();
  try {
    return decodeURIComponent(hash);
  } catch {
    return hash;
  }
}

export function App(props: { lang: string }) {
  const [searchQuery, setSearchQuery] = createSignal<string>();

  // `equals: false`: the same text typed in the URL again is still a new search.
  const [initValue, setInitValue] = createSignal<string>(undefined, {
    equals: false,
  });
  const [debug, setDebug] = createSignal<boolean>(false);

  onMount(() => {
    const hash = hashSearch();
    if (hash !== "" && !hash.startsWith("_")) {
      setInitValue(hash);
    }

    // A domain typed into the URL after `#` searches too.
    const onHashChange = () => {
      const text = hashSearch();
      if (text === "" || text.startsWith("_") || text === searchQuery()) return;
      setInitValue(text);
    };
    window.addEventListener("hashchange", onHashChange);
    onCleanup(() => {
      window.removeEventListener("hashchange", onHashChange);
    });

    const urlSearchParams = new URLSearchParams(window.location.search);
    if (urlSearchParams.get("debug") !== null) {
      setDebug(true);
    }
  });

  const brief = createBrief(searchQuery, {
    get lang() {
      return props.lang;
    },
    app: { name: "website" },
    cache: local_storage_cache,
    canBypassCORS: false,
    visits: unavailable_error(
      // Each language has its own page, so `lang` never changes here.
      // eslint-disable-next-line solid/reactivity
      i18n("Only available in the extension", props.lang),
      "#_get",
    ),
  });

  const search = (text: string) => {
    if (
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      navigator.storage !== undefined &&
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      navigator.storage.persist !== undefined
    ) {
      navigator.storage.persist().catch(console.error);
    }

    window.location.hash = text;

    // The same text again is not a new query, but the user asked for it.
    if (text === searchQuery()) {
      brief.reload();
    } else {
      setSearchQuery(text);
    }

    resetErrorBoundaries();
  };

  const reload = () => {
    if (searchQuery() === undefined) return;

    // A forced refresh: the cached lists download again too.
    brief.reload({ force: true });

    resetErrorBoundaries();
  };

  return (
    <div class="xs:w-sm relative flex w-xs flex-col gap-2">
      <ErrorBoundary
        fallback={(error: Error) => {
          console.error(error);
          return (
            <div class="bg-container ring-border rounded-lg p-4 ring-1">
              <div class="relative h-8 p-1">
                <Issue
                  app={{ name: "website" }}
                  lang={props.lang}
                  error={error}
                />
              </div>
            </div>
          );
        }}
      >
        <SearchBar
          lang={props.lang}
          initValue={initValue()}
          reload={() => {
            reload();
          }}
          search={(text) => {
            search(text);
          }}
        />

        <div class="bg-container ring-border rounded-lg p-4 ring-1">
          <div class="flex flex-col">
            <Brief brief={brief}>
              <Show when={debug()}>
                <BriefDebug brief={brief} />
              </Show>
            </Brief>
          </div>
        </div>
      </ErrorBoundary>
    </div>
  );
}
