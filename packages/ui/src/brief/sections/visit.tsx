import { frequency, past_period } from "@/brief/parts/date/text";
import { IconCalendar1, IconHistory } from "@/kit/icon";
import {
  unavailable_error,
  type UnavailableError,
} from "@/shell/issue/unavailable";
import i18n from "@istrust/i18n";
import { history, keys, type VisitReader } from "@istrust/lookup";
import { Show } from "solid-js";
import { defineItem, requires, type Section } from "./section";

const history_note = (lang: string) =>
  i18n("Read locally from this browser", lang);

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
          {past_period(props.lang, first(), props.now)}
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
      {frequency(props.lang, props.finding.value, props.now)}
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
