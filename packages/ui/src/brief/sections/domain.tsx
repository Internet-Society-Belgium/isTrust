import i18n from "@istrust/i18n";
import { keys } from "@istrust/lookup";
import { Show } from "solid-js";
import { DatePastPeriod } from "../../components/date";
import { TermDNSSEC } from "../../components/term";
import {
  IconCalendarPlus,
  IconShield,
  IconShieldCheck,
  IconShieldX,
} from "../../kit/icon";
import { after_mount } from "../../kit/motion";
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

const dnssec = defineItem({
  testid: "dnssec",
  shows: keys.server.dnssec,
  title: (lang) => `${i18n("Protection with", lang)} DNSSEC`,
  Description: (props) => (
    <>
      {i18n("Protection with", props.lang)} <TermDNSSEC lang={props.lang} />
    </>
  ),
  // A plain shield until DNSSEC answers. A shield that changes after the
  // first render fades in (`keyed` makes a new one for each icon).
  Icon: (props) => {
    const arrived = after_mount();
    const shield = () => {
      const value = props.finding?.value;
      if (value === undefined) return IconShield;
      return value ? IconShieldCheck : IconShieldX;
    };
    return (
      <Show when={shield()} keyed>
        {(Shield) => (
          <span class="flex" classList={{ "animate-fade-in": arrived() }}>
            <Shield />
          </span>
        )}
      </Show>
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
