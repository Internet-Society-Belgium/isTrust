import i18n from "@istrust/i18n";
import { keys } from "@istrust/lookup";
import { Show, useContext } from "solid-js";
import { EnvContext, EvidenceRow } from "../../evidence";
import { DateFrequency, DatePastPeriod } from "../../kit/date";
import { IconCalendar1, IconCalendarCheck } from "../../kit/icon";
import { defineItem, type Section } from "./section";

const first_visit = defineItem({
  testid: "first-visit",
  shows: keys.domain.history,
  title: (lang) => i18n("First visit", lang),
  Icon: IconCalendar1,
  Content: (props) => {
    const env = useContext(EnvContext);
    return (
      <EvidenceRow
        finding={props.finding}
        rules={["domain.never-visited", "domain.first-visit-today"]}
      >
        <Show when={props.finding.value.at(0)}>
          {(first) => (
            <>
              {i18n("First visited", env.lang)}{" "}
              <DatePastPeriod lang={env.lang} date={first()} />
            </>
          )}
        </Show>
      </EvidenceRow>
    );
  },
});

const visit_frequency = defineItem({
  testid: "visit-frequency",
  shows: keys.domain.history,
  title: (lang) => i18n("Frequency of visits", lang),
  Icon: IconCalendarCheck,
  Content: (props) => {
    const env = useContext(EnvContext);
    return (
      <EvidenceRow
        finding={props.finding}
        rules={["domain.not-enough-history"]}
      >
        {i18n("Visited", env.lang)}{" "}
        <DateFrequency lang={env.lang} dates={props.finding.value} />
      </EvidenceRow>
    );
  },
});

export const visit: Section = {
  title: (lang) => i18n("Visit", lang),
  items: [first_visit, visit_frequency],
};
