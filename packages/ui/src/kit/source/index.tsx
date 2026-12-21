import i18n from "@istrust/i18n";
import { For, Show } from "solid-js";
import { Country } from "../country";
import {
  IconArrowUpRight,
  IconInfo,
  IconSearch,
  IconShieldCheck,
} from "../icon";
import { Popover } from "../popover";
import {
  group_sources,
  link_label,
  type SourceGroup,
  type SourceItem,
} from "./group";

export type { SourceItem };

// The trigger's hover colour: the colour of the rule it belongs to, if any.
// Written out in full, so Tailwind finds the classes.
const HOVER = {
  good: "hover:bg-good/10",
  warning: "hover:bg-warning/10",
  bad: "hover:bg-bad/10",
};

// Each heading in its own call, so the i18n types find it.
function heading(text: SourceGroup["heading"], lang: string) {
  switch (text) {
    case "Verified by":
      return i18n("Verified by", lang);
    case "Same in other sources":
      return i18n("Same in other sources", lang);
    case "Sources":
      return i18n("Sources", lang);
    case "Source":
      return i18n("Source", lang);
  }
}

export function Source(props: {
  sources: SourceItem[];
  lang: string;
  // A claim about the owner: sources that verified it come first.
  owner?: boolean;
  // Read from the browser on this device, as the visit history.
  local?: boolean;
  type?: "good" | "warning" | "bad";
}) {
  return (
    <Show when={props.sources.length > 0}>
      <Popover
        trigger={<IconInfo />}
        label={i18n("Sources", props.lang)}
        triggerClass={
          props.type === undefined
            ? "hover:bg-container-darker"
            : HOVER[props.type]
        }
      >
        <For each={group_sources(props.sources, props.owner === true)}>
          {(group) => (
            <div class="border-border px-2.5 pt-2 pb-1.5 not-first:border-t">
              <div
                class={`mb-0.5 flex items-center gap-1.5 text-[11.5px] leading-4 ${group.verified ? "text-good font-semibold" : "text-muted font-medium"}`}
              >
                <span
                  class={`flex-none text-base ${group.verified ? "" : "text-dimmed"}`}
                >
                  <Show when={group.verified} fallback={<IconSearch />}>
                    <IconShieldCheck />
                  </Show>
                </span>
                <span class="min-w-0 wrap-anywhere">
                  {heading(group.heading, props.lang)}
                </span>
              </div>
              <For each={group.sources}>
                {(source) => (
                  <div class="min-w-0 py-0.75 pl-5.5">
                    <div class="flex flex-wrap items-center gap-x-1.5 text-[13px] leading-4.5 font-medium">
                      <span class="min-w-0 wrap-anywhere">
                        {source.organization}
                      </span>
                      <Show when={source.country}>
                        {(country) => (
                          <Country
                            lang={props.lang}
                            type="icon"
                            value={country()}
                          />
                        )}
                      </Show>
                    </div>
                    <Show when={props.local === true}>
                      <span class="text-muted block text-[11.5px] leading-4">
                        {i18n(
                          "Your history on this device. Not shared.",
                          props.lang,
                        )}
                      </span>
                    </Show>
                    <For each={source.links}>
                      {(link) => (
                        <a
                          href={link}
                          target="_blank"
                          class="group text-muted flex w-fit max-w-full items-center gap-0.75 text-[11.5px] leading-4.25"
                        >
                          <span class="min-w-0 truncate underline-offset-2 group-hover:underline">
                            {link_label(link)}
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
          )}
        </For>
      </Popover>
    </Show>
  );
}
