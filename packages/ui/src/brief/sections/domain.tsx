import i18n from "@istrust/i18n";
import { keys } from "@istrust/lookup";
import { Match, Show, Switch, useContext } from "solid-js";
import { EnvContext, EvidenceRow } from "../../evidence";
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
  title: (lang) => i18n("Registration", lang),
  Icon: IconCalendar1,
  Content: (props) => {
    const env = useContext(EnvContext);
    return (
      <EvidenceRow
        finding={props.finding}
        rules={["domain.registered-6-months", "domain.registered-1-year"]}
      >
        <Show when={props.index === 0} fallback={i18n("and", env.lang)}>
          {i18n("Registered", env.lang)}
        </Show>{" "}
        <DatePastPeriod lang={env.lang} date={props.finding.value} />
      </EvidenceRow>
    );
  },
});

const dnssec = defineItem({
  testid: "dnssec",
  shows: keys.server.dnssec,
  title: (lang) => `${i18n("Protection with", lang)} DNSSEC`,
  Description: () => {
    const env = useContext(EnvContext);
    return (
      <>
        {i18n("Protection with", env.lang)} <TermDNSSEC lang={env.lang} />
      </>
    );
  },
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
  Content: (props) => {
    const env = useContext(EnvContext);
    return (
      <>
        <Show
          when={props.finding.value}
          fallback={i18n("Not protected with", env.lang)}
        >
          {i18n("Protected with", env.lang)}
        </Show>{" "}
        <TermDNSSEC lang={env.lang} />
      </>
    );
  },
});

export const domain: Section = {
  title: (lang) => i18n("Domain", lang),
  items: [registration, dnssec],
};
