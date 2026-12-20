import { frequency, pastPeriod } from "./text";

export function DatePastPeriod(props: { lang: string; date: string }) {
  return <span>{pastPeriod(props.lang, props.date, new Date())}</span>;
}

export function DateFrequency(props: { lang: string; dates: string[] }) {
  return <span>{frequency(props.lang, props.dates, new Date())}</span>;
}
