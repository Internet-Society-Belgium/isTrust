import i18n from "@istrust/i18n";
import { Show, useContext } from "solid-js";
import { EnvContext, EvidenceRow } from "../evidence";
import { DateFrequency, DatePastPeriod } from "../kit/date";
import { IconCalendar1, IconCalendarCheck } from "../kit/icon";
import { IssueLink } from "../kit/issue";
import type { Brief } from "./create";
import { Section, SectionItem } from "./section";
import { views } from "./views";

export function Visit(props: { brief: Brief; unavailable: string }) {
  const env = useContext(EnvContext);

  return (
    <Section
      title={i18n("Visit", env.lang)}
      suffix={
        <Show when={props.brief.states(views.visit.history).length === 0}>
          <IssueLink href={`${env.base ?? ""}#_get`}>
            {props.unavailable}
          </IssueLink>
        </Show>
      }
    >
      <SectionItem
        testid="first-visit"
        brief={props.brief}
        shows={views.visit.history}
        title={i18n("First visit", env.lang)}
        prefix={<IconCalendar1 />}
      >
        {(visits) => (
          <EvidenceRow
            finding={visits}
            rules={["domain.never-visited", "domain.first-visit-today"]}
          >
            <Show when={visits.value.at(0)}>
              {(first) => (
                <>
                  {i18n("First visited", env.lang)}{" "}
                  <DatePastPeriod lang={env.lang} date={first()} />
                </>
              )}
            </Show>
          </EvidenceRow>
        )}
      </SectionItem>

      <SectionItem
        testid="visit-frequency"
        brief={props.brief}
        shows={views.visit.history}
        title={i18n("Frequency of visits", env.lang)}
        prefix={<IconCalendarCheck />}
      >
        {(visits) => (
          <EvidenceRow finding={visits} rules={["domain.not-enough-history"]}>
            {i18n("Visited", env.lang)}{" "}
            <DateFrequency lang={env.lang} dates={visits.value} />
          </EvidenceRow>
        )}
      </SectionItem>
    </Section>
  );
}
