import i18n from "@istrust/i18n";
import { keys } from "@istrust/lookup";
import { Show } from "solid-js";
import { DateFrequency, DatePastPeriod } from "../../kit/date";
import { IconCalendar1, IconCalendarCheck } from "../../kit/icon";
import { defineItem, type Section } from "./section";

const first_visit = defineItem({
  testid: "first-visit",
  shows: keys.domain.history,
  rules: ["domain.never-visited", "domain.first-visit-today"],
  title: (lang) => i18n("First visit", lang),
  Icon: IconCalendar1,
  Content: (props) => (
    <Show when={props.finding.value.at(0)}>
      {(first) => (
        <>
          {i18n("First visited", props.lang)}{" "}
          <DatePastPeriod lang={props.lang} date={first()} />
        </>
      )}
    </Show>
  ),
});

const visit_frequency = defineItem({
  testid: "visit-frequency",
  shows: keys.domain.history,
  rules: ["domain.not-enough-history"],
  title: (lang) => i18n("Frequency of visits", lang),
  Icon: IconCalendarCheck,
  Content: (props) => (
    <>
      {i18n("Visited", props.lang)}{" "}
      <DateFrequency lang={props.lang} dates={props.finding.value} />
    </>
  ),
});

export const visit: Section = {
  title: (lang) => i18n("Visit", lang),
  items: [first_visit, visit_frequency],
};
