import i18n from "@istrust/i18n";
import { For, JSX, Show } from "solid-js";
import { Country } from "../country";
import { day_text } from "../date/text";
import {
  IconArrowUpRight,
  IconInfo,
  IconSearch,
  IconShieldCheck,
} from "../icon";
import { Popover } from "../popover";
import { link_label, split_sources, type SourceItem } from "./group";

export type { SourceItem };

// The trigger's hover colour: the colour of the rule it belongs to, if any.
// Written out in full, so Tailwind finds the classes.
const HOVER = {
  good: "hover:bg-good/10",
  warning: "hover:bg-warning/10",
  bad: "hover:bg-bad/10",
};

export function Source<S extends SourceItem>(props: {
  sources: S[];
  lang: string;
  // The sources that verified the claim: they come first.
  // eslint-disable-next-line no-unused-vars
  verified?: (source: S) => boolean;
  // Said under each source, such as where its data stays.
  note?: string;
  type?: "good" | "warning" | "bad";
  // What opens the sources, in place of the info icon, and what heads them.
  trigger?: JSX.Element;
  heading?: JSX.Element;
}) {
  const split = () => split_sources(props.sources, props.verified);

  return (
    <Show when={props.sources.length > 0 || props.trigger !== undefined}>
      <Popover
        trigger={props.trigger ?? <IconInfo />}
        label={i18n("Sources", props.lang)}
        triggerClass={
          props.type === undefined
            ? "hover:bg-container-darker"
            : HOVER[props.type]
        }
      >
        <Show when={props.heading}>
          <div class="px-2.5 py-1.75">{props.heading}</div>
        </Show>
        <Show when={split().verified.length > 0}>
          <SourceGroup
            verified
            heading={i18n("Verified by", props.lang)}
            sources={split().verified}
            lang={props.lang}
          />
        </Show>
        <Show when={split().others.length > 0}>
          <SourceGroup
            heading={
              split().verified.length > 0
                ? i18n("Also stated by", props.lang)
                : i18n("Sources", props.lang)
            }
            sources={split().others}
            lang={props.lang}
            note={props.note}
          />
        </Show>
      </Popover>
    </Show>
  );
}

function SourceGroup(props: {
  verified?: boolean;
  heading: string;
  sources: SourceItem[];
  lang: string;
  note?: string;
}) {
  return (
    <div class="border-border px-2.5 py-1.75 not-first:border-t">
      <div
        class={`mb-1.5 flex items-center gap-1 text-[11px] leading-4 ${props.verified === true ? "text-good font-semibold" : "text-muted font-medium"}`}
      >
        <span
          class={`flex-none text-[13px] ${props.verified === true ? "" : "text-dimmed"}`}
        >
          <Show when={props.verified} fallback={<IconSearch />}>
            <IconShieldCheck />
          </Show>
        </span>
        <span class="min-w-0 wrap-anywhere">{props.heading}</span>
      </div>
      <div class="flex flex-col gap-1.25">
        <For each={props.sources}>
          {(source) => (
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-x-1.5 text-[13px] leading-4.25 font-medium">
                <span class="min-w-0 wrap-anywhere">{source.organization}</span>
                <Show when={source.country}>
                  {(country) => (
                    <Country lang={props.lang} type="icon" value={country()} />
                  )}
                </Show>
              </div>
              <Show when={source.issued}>
                {(issued) => (
                  <span class="text-muted block text-[11.5px] leading-4">
                    {i18n("Issued #", props.lang, [
                      day_text(props.lang, issued()),
                    ])}
                  </span>
                )}
              </Show>
              <Show when={props.note}>
                {(note) => (
                  <span class="text-muted block text-[11.5px] leading-4">
                    {note()}
                  </span>
                )}
              </Show>
              <For each={source.links}>
                {(link) => (
                  <a
                    href={link.href}
                    target="_blank"
                    class="group text-muted flex w-fit max-w-full items-center gap-0.75 text-[11.5px] leading-4.25"
                  >
                    <span class="min-w-0 truncate underline-offset-2 group-hover:underline">
                      {link_label(link.href)}
                    </span>
                    <span class="flex-none text-[9px]">
                      <IconArrowUpRight />
                    </span>
                  </a>
                )}
              </For>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}
