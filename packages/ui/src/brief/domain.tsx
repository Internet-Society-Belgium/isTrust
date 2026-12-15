import i18n from "@istrust/i18n";
import { Match, Show, Switch, useContext } from "solid-js";
import { EnvContext, EvidenceRow } from "../evidence";
import { DatePastPeriod } from "../kit/date";
import {
  IconCalendar1,
  IconShield,
  IconShieldCheck,
  IconShieldX,
} from "../kit/icon";
import { TermDNSSEC } from "../kit/term";
import type { Brief } from "./create";
import { Section, SectionItem } from "./section";
import { views } from "./views";

export function Domain(props: { brief: Brief }) {
  const env = useContext(EnvContext);

  return (
    <Section title={i18n("Domain", env.lang)}>
      <SectionItem
        testid="registration"
        brief={props.brief}
        shows={views.domain.registration}
        title={i18n("Registration", env.lang)}
        prefix={<IconCalendar1 />}
      >
        {(registration, index) => (
          <EvidenceRow
            finding={registration}
            rules={["domain.registered-6-months", "domain.registered-1-year"]}
          >
            <Show when={index === 0} fallback={i18n("and", env.lang)}>
              {i18n("Registered", env.lang)}
            </Show>{" "}
            <DatePastPeriod lang={env.lang} date={registration.value} />
          </EvidenceRow>
        )}
      </SectionItem>

      <SectionItem
        testid="dnssec"
        brief={props.brief}
        shows={views.domain.dnssec}
        title={`${i18n("Protection with", env.lang)} DNSSEC`}
        description={
          <>
            {i18n("Protection with", env.lang)} <TermDNSSEC lang={env.lang} />
          </>
        }
        prefix={
          <Show
            when={props.brief.arrived().get(views.domain.dnssec).at(0)}
            fallback={<IconShield />}
          >
            {(valid) => (
              <Switch fallback={<IconShieldX />}>
                <Match when={valid().value}>
                  <IconShieldCheck />
                </Match>
              </Switch>
            )}
          </Show>
        }
      >
        {(valid) => (
          <>
            {valid.value
              ? i18n("Protected with", env.lang)
              : i18n("Not protected with", env.lang)}{" "}
            <TermDNSSEC lang={env.lang} />
          </>
        )}
      </SectionItem>
    </Section>
  );
}
