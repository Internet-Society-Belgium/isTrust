import i18n from "@istrust/i18n";
import { createEffect, createSignal, JSX, on, onMount } from "solid-js";
import { IconNext, IconPrevious, IconReload } from "../../kit/icon";
import { Tip } from "../../kit/tip";
import { IconIsTrust } from "../logo";

export function SearchBar(props: {
  lang: string;
  initValue?: string;
  reload: () => void;
  // eslint-disable-next-line no-unused-vars
  search: (text: string) => void;
}) {
  const [historyIndex, setHistoryIndex] = createSignal<number>(0);
  const [history, setHistory] = createSignal<string[]>([]);

  let input!: HTMLInputElement;

  onMount(() => {
    input.focus({
      preventScroll: true,
    });
  });

  // Each new value, from the URL or at mount, fills the input and searches.
  createEffect(
    on(
      () => props.initValue,
      (value) => {
        if (value === undefined) return;
        input.value = value;
        search(value);
      },
    ),
  );

  const search = (text: string) => {
    const newHistory = [...history(), text];
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);

    props.search(text);
  };

  const searchFromHistoryIndex = (offset: number) => {
    const newHistoryIndex = Math.max(
      0,
      Math.min(historyIndex() + offset, history().length),
    );

    setHistoryIndex(newHistoryIndex);

    const historyItem = history().at(newHistoryIndex);
    if (historyItem === undefined) return;

    input.value = historyItem;
    props.search(historyItem);
  };

  return (
    <div class="bg-container ring-border flex items-center gap-1 rounded-md p-1.5 ring-1">
      <BarButton
        label={i18n("Previous", props.lang)}
        disabled={historyIndex() <= 0}
        onClick={() => {
          searchFromHistoryIndex(-1);
        }}
      >
        <IconPrevious />
      </BarButton>
      <BarButton
        label={i18n("Next", props.lang)}
        disabled={historyIndex() >= history().length - 1}
        onClick={() => {
          searchFromHistoryIndex(1);
        }}
      >
        <IconNext />
      </BarButton>
      {/* A forced refresh: the checks run again and the lists download again. */}
      <BarButton
        label={i18n("Refresh", props.lang)}
        disabled={history().length <= 0}
        onClick={() => {
          props.reload();
        }}
      >
        <IconReload />
      </BarButton>
      <form
        class="flex flex-1 gap-1 pl-1.5"
        onSubmit={(e) => {
          e.preventDefault();

          const formData = new FormData(e.currentTarget);

          const q = formData.get("q") as string | null;
          if (q !== null) {
            search(q);
          }
        }}
      >
        <input
          ref={input}
          type="q"
          name="q"
          spellcheck={false}
          class="bg-container-darker placeholder:text-dimmed w-full flex-1 rounded-md border-0 px-2.5 py-1 text-sm"
          placeholder="https://istrust.org/"
        />
        <BarButton label={i18n("Search", props.lang)} type="submit">
          <IconIsTrust />
        </BarButton>
      </form>
    </div>
  );
}

// An icon button of the bar. Its tip is its name; a disabled one has none.
function BarButton(props: {
  label: string;
  disabled?: boolean;
  type?: "submit";
  onClick?: () => void;
  children: JSX.Element;
}) {
  return (
    <Tip
      content={props.label}
      kind="control"
      disabled={props.disabled}
      class="flex flex-none"
    >
      <button
        aria-label={props.label}
        type={props.type ?? "button"}
        disabled={props.disabled}
        class="enabled:hover:bg-container-darker disabled:text-dimmed flex-none rounded p-1.5 transition-colors disabled:cursor-not-allowed pointer-coarse:p-2.5"
        onClick={() => props.onClick?.()}
      >
        {props.children}
      </button>
    </Tip>
  );
}
