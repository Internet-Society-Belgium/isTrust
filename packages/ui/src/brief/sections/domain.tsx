import i18n from "@istrust/i18n";
import { keys } from "@istrust/lookup";
import { For, Show } from "solid-js";
import { DatePastPeriod } from "../../kit/date";
import {
  IconCalendarPlus,
  IconShield,
  IconShieldCheck,
  IconShieldX,
} from "../../kit/icon";
import { TermDNSSEC } from "../../kit/term";
import { defineItem, type Section } from "./section";

const registration = defineItem({
  testid: "registration",
  shows: keys.domain.registration,
  rules: ["domain.registered-6-months", "domain.registered-1-year"],
  title: (lang) => i18n("Registration", lang),
  Icon: IconCalendarPlus,
  Content: (props) => (
    <>
      <Show when={props.index === 0} fallback={i18n("and", props.lang)}>
        {i18n("Registered", props.lang)}
      </Show>{" "}
      <DatePastPeriod lang={props.lang} date={props.finding.value} />
    </>
  ),
});

// A plain shield until DNSSEC answers.
const SHIELDS = {
  unknown: IconShield,
  protected: IconShieldCheck,
  unprotected: IconShieldX,
};
type Shield = keyof typeof SHIELDS;

const shield = (protection?: boolean): Shield =>
  protection === undefined
    ? "unknown"
    : protection
      ? "protected"
      : "unprotected";

const dnssec = defineItem({
  testid: "dnssec",
  shows: keys.server.dnssec,
  title: (lang) => `${i18n("Protection with", lang)} DNSSEC`,
  Description: (props) => (
    <>
      {i18n("Protection with", props.lang)} <TermDNSSEC lang={props.lang} />
    </>
  ),
  // All the shields share one cell, so a change cross-fades: the one `current`
  // names is shown, the others fade out. Transitions don't run on the first
  // render, so nothing moves until the shield changes.
  Icon: (props) => {
    const current = () => shield(props.finding?.value);
    return (
      <span class="grid">
        <For each={Object.keys(SHIELDS) as Shield[]}>
          {(key) => {
            const Icon = SHIELDS[key];
            return (
              <span
                aria-hidden={key !== current()}
                class="ease-settle col-start-1 row-start-1 flex transition"
                classList={{
                  "opacity-100 duration-240": key === current(),
                  "opacity-0 scale-92 duration-160 motion-reduce:scale-100":
                    key !== current(),
                }}
              >
                <Icon />
              </span>
            );
          }}
        </For>
      </span>
    );
  },
  Content: (props) => (
    <>
      <Show
        when={props.finding.value}
        fallback={i18n("Not protected with", props.lang)}
      >
        {i18n("Protected with", props.lang)}
      </Show>{" "}
      <TermDNSSEC lang={props.lang} />
    </>
  ),
});

export const domain: Section = {
  title: (lang) => i18n("Domain", lang),
  items: [registration, dnssec],
};
