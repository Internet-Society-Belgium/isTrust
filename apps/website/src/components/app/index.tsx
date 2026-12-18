// https://github.com/PeculiarVentures/x509#%EF%B8%8F-reflect-polyfill-required
import "reflect-metadata";
import i18n from "@istrust/i18n";
import {
  Brief,
  BriefDebug,
  createBrief,
  unavailable_error,
  type Cache,
} from "@istrust/ui/brief/index";
import { Issue } from "@istrust/ui/kit/issue/index";
import { SearchBar } from "@istrust/ui/kit/search/index";
import {
  createSignal,
  ErrorBoundary,
  onMount,
  resetErrorBoundaries,
  Show,
} from "solid-js";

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

export function App(props: { lang: string }) {
  const [searchQuery, setSearchQuery] = createSignal<string>();

  const [initValue, setInitValue] = createSignal<string>();
  const [debug, setDebug] = createSignal<boolean>(false);

  onMount(() => {
    const hash = window.location.hash.replace(/^#/, "").trim();
    if (hash !== "" && !hash.startsWith("_")) {
      setInitValue(hash);
    }

    const urlSearchParams = new URLSearchParams(window.location.search);
    if (urlSearchParams.get("debug") !== null) {
      setDebug(true);
    }
  });

  const brief = createBrief(searchQuery, {
    get lang() {
      return props.lang;
    },
    cache,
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

    localStorage.clear();
    brief.reload();

    resetErrorBoundaries();
  };

  return (
    <div class="xs:w-sm relative flex w-xs flex-col gap-2">
      <ErrorBoundary
        fallback={(error: Error) => (
          <div class="bg-container ring-border rounded-lg p-4 ring-1">
            <div class="relative h-8 p-1">
              <Issue lang={props.lang} error={error} />
            </div>
          </div>
        )}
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
