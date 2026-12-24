import i18n from "@istrust/i18n";
import type * as lookup from "@istrust/lookup";
import type { RuleCategory } from "@istrust/rules";
import { For, JSX, Show } from "solid-js";
import { Dynamic } from "solid-js/web";
import { Country } from "../country";
import {
  IconDatabase,
  IconFileSearch,
  IconHouse,
  IconInfo,
  IconServer,
  IconShieldCheck,
} from "../icon";
import { Popover } from "../popover";
import { Tip } from "../tip";
import { link_label, split_sources } from "./group";

// The trigger's hover colour: the colour of the rule it belongs to, if any.
// Written out in full, so Tailwind finds the classes.
const HOVER = {
  positive: "hover:bg-positive/10",
  caution: "hover:bg-caution/10",
  negative: "hover:bg-negative/10",
};

export function Source<S extends lookup.Source>(props: {
  sources: S[];
  lang: string;
  // The sources that verified the claim: they come first.
  // eslint-disable-next-line no-unused-vars
  verified?: (source: S) => boolean;
  // Said under each source, such as where its data stays.
  note?: string;
  category?: Exclude<RuleCategory, "neutral">;
}) {
  const split = () => split_sources(props.sources, props.verified);

  return (
    <Show when={props.sources.length > 0}>
      <Popover
        trigger={<IconInfo />}
        label={i18n("Sources", props.lang)}
        triggerClass={
          props.category === undefined
            ? "hover:bg-container-darker"
            : HOVER[props.category]
        }
      >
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

// Each kind's icon and name, the name read with the link's address. Their
// order is the order of a source's links: most telling first.
const KINDS: Record<
  lookup.LinkKind,
  // eslint-disable-next-line no-unused-vars
  { Icon: () => JSX.Element; name: (lang: string) => string }
> = {
  record: { Icon: IconFileSearch, name: (lang) => i18n("Record", lang) },
  data: { Icon: IconDatabase, name: (lang) => i18n("Data", lang) },
  service: { Icon: IconServer, name: (lang) => i18n("Service", lang) },
  website: { Icon: IconHouse, name: (lang) => i18n("Website", lang) },
};

// A source's links, most telling kind first; the same kind keeps its order.
function by_kind(links: lookup.Link[]) {
  const order = Object.keys(KINDS);
  return [...links].sort(
    (a, b) => order.indexOf(a.kind) - order.indexOf(b.kind),
  );
}

function SourceGroup(props: {
  verified?: boolean;
  heading: string;
  sources: lookup.Source[];
  lang: string;
  note?: string;
}) {
  return (
    <div class="border-border px-2.5 py-2 not-first:border-t">
      <div
        class={`mb-0.5 flex items-center gap-1 text-xs leading-4 ${props.verified === true ? "text-positive font-semibold" : "text-muted font-medium"}`}
      >
        <Show when={props.verified}>
          <span class="flex-none text-sm">
            <IconShieldCheck />
          </span>
        </Show>
        <span class="min-w-0 wrap-anywhere">{props.heading}</span>
      </div>
      <div class="flex flex-col gap-1.5">
        <For each={props.sources}>
          {(source) => (
            <div class="min-w-0">
              <div class="flex items-center gap-0.5">
                {/* The flag follows the name, on its last line. */}
                <span class="min-w-0 flex-1 text-sm leading-4.5 font-medium wrap-anywhere">
                  {source.organization}
                  <Show when={source.country}>
                    {(country) => (
                      <span class="ml-1.5 inline-flex align-[-3px]">
                        <Country
                          lang={props.lang}
                          type="icon"
                          value={country()}
                        />
                      </span>
                    )}
                  </Show>
                </span>
                <span class="flex flex-none">
                  <For each={by_kind(source.links)}>
                    {(link) => {
                      const label = () =>
                        `${KINDS[link.kind].name(props.lang)} · ${link_label(link.href)}`;
                      return (
                        <Tip content={label()} names class="flex">
                          <a
                            href={link.href}
                            target="_blank"
                            aria-label={label()}
                            class="text-dimmed relative flex p-0.5 text-[13px] transition-colors hover:text-slate-900 focus-visible:text-slate-900 pointer-coarse:before:absolute pointer-coarse:before:-inset-2"
                          >
                            <Dynamic component={KINDS[link.kind].Icon} />
                          </a>
                        </Tip>
                      );
                    }}
                  </For>
                </span>
              </div>
              <Show when={props.note}>
                {(note) => (
                  <span class="text-muted block text-xs leading-4">
                    {note()}
                  </span>
                )}
              </Show>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}
