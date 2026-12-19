import i18n from "@istrust/i18n";
import { keys } from "@istrust/lookup";
import { Match, Show, Switch } from "solid-js";
import { DatePastPeriod } from "../../kit/date";
import {
  IconCalendar1,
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
  Icon: IconCalendar1,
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
  Icon: (props) => (
    <Switch fallback={<IconShield />}>
      <Match when={props.finding?.value === true}>
        <IconShieldCheck />
      </Match>
      <Match when={props.finding?.value === false}>
        <IconShieldX />
      </Match>
    </Switch>
  ),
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
