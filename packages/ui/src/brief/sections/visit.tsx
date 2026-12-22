import i18n from "@istrust/i18n";
import { history, keys, type VisitReader } from "@istrust/lookup";
import { Show } from "solid-js";
import { DateFrequency, DatePastPeriod } from "../../kit/date";
import { IconCalendar1, IconHistory } from "../../kit/icon";
import { unavailable_error, type UnavailableError } from "../model/env";
import { defineItem, requires, type Section } from "./section";

// What the visits are, under their source: the user's browser.
const history_note = (lang: string) =>
  i18n("Local history of this browser. Never leaves this device.", lang);

// Why an app that can read the history has no visits: the browser keeps them.
export const history_unavailable = (lang: string) =>
  unavailable_error(i18n("Browser doesn't share history", lang));

const first_visit = defineItem({
  testid: "first-visit",
  shows: keys.domain.history,
  rules: ["domain.never-visited", "domain.first-visit-today"],
  title: (lang) => i18n("First visit", lang),
  sourceNote: history_note,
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
  sourceNote: history_note,
  Icon: IconHistory,
  Content: (props) => (
    <>
      {i18n("Visited", props.lang)}{" "}
      <DateFrequency lang={props.lang} dates={props.finding.value} />
    </>
  ),
});

// The visits, read with the app's reader, or why the app has none.
export const visit = (visits: VisitReader | UnavailableError): Section =>
  requires(
    {
      title: (lang) => i18n("Visit", lang),
      items: [first_visit, visit_frequency],
    },
    visits,
    history,
  );
