import i18n from "@istrust/i18n";

export function past_period(lang: string, date: string, now: Date) {
  const then = new Date(date);

  const millisecond = Math.abs(now.getTime() - then.getTime());

  const minute = millisecond / 1000 / 60;

  if (minute < 60) {
    const m = Math.round(minute);

    if (m === 0) return i18n("now", lang);
    if (m === 1) return i18n("# minute ago", lang, [m.toString()]);
    return i18n("# minutes ago", lang, [m.toString()]);
  }

  const hour = minute / 60;
  if (hour < 24) {
    const h = Math.round(hour);

    if (h === 0) return i18n("now", lang);
    if (h === 1) return i18n("# hour ago", lang, [h.toString()]);
    return i18n("# hours ago", lang, [h.toString()]);
  }

  const day = hour / 24;
  if (day < 30) {
    const d = Math.round(day);

    if (d === 0) return i18n("now", lang);
    if (d === 1) return i18n("# day ago", lang, [d.toString()]);
    return i18n("# days ago", lang, [d.toString()]);
  }

  // At least 1: 30 days can be less than a month.
  let whole = 0;
  while (
    new Date(now).setMonth(now.getMonth() - (whole + 1)) >= then.getTime()
  ) {
    whole++;
  }
  const month = Math.max(1, whole);

  if (month < 12) {
    const m = Math.round(month);

    if (m === 1) return i18n("# month ago", lang, [m.toString()]);
    return i18n("# months ago", lang, [m.toString()]);
  }

  const year = month / 12;

  const y = Math.round(year);

  if (y === 1) return i18n("# year ago", lang, [y.toString()]);
  return i18n("# years ago", lang, [y.toString()]);
}

function average(values: number[], range: number) {
  let sum = 0;
  for (const count of values) {
    sum += count;
  }
  const avg = sum / range;

  return isNaN(avg) ? 0 : avg;
}

function week_number(date: Date) {
  // Whole days in UTC, so the time of day and DST don't move the week.
  const day_of_year =
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      Date.UTC(date.getFullYear(), 0, 0)) /
      (24 * 60 * 60 * 1000) +
    1;

  return Math.floor(day_of_year / 7);
}

export function frequency(lang: string, dates: string[], now: Date) {
  const unique = new Set<string>();
  for (const previous_date of dates) {
    const date = new Date(previous_date);
    unique.add(date.toDateString());
  }

  const unique_dates = [...unique.values()];

  const first_unique_date = unique_dates.at(0);
  const first = new Date(
    first_unique_date !== undefined ? first_unique_date : now,
  );

  const range_week =
    1 +
    week_number(now) -
    week_number(first) +
    52 * (now.getFullYear() - first.getFullYear());

  const count_per_week = new Map<string, number>();
  for (const previous_date of unique_dates) {
    const date = new Date(previous_date);

    const week = week_number(date);

    const date_string = `${date.getFullYear().toString()}-${week.toString()}`;

    const count = count_per_week.get(date_string);
    count_per_week.set(date_string, (count !== undefined ? count : 0) + 1);
  }

  const average_per_week = average([...count_per_week.values()], range_week);

  if (average_per_week >= 1) {
    const days = Math.round(average_per_week);

    if (days === 1) return i18n("# day per week", lang, [days.toString()]);
    return i18n("# days per week", lang, [days.toString()]);
  }

  const range_month =
    1 +
    now.getMonth() -
    first.getMonth() +
    12 * (now.getFullYear() - first.getFullYear());

  const count_per_month = new Map<string, number>();
  for (const previous_date of unique_dates) {
    const date = new Date(previous_date);
    const date_string = `${date.getFullYear().toString()}-${date.getMonth().toString()}`;

    const count = count_per_month.get(date_string);
    count_per_month.set(date_string, (count !== undefined ? count : 0) + 1);
  }

  const average_per_month = average([...count_per_month.values()], range_month);

  if (average_per_month >= 1) {
    const days = Math.round(average_per_month);

    if (days === 1) return i18n("# day per month", lang, [days.toString()]);
    return i18n("# days per month", lang, [days.toString()]);
  }

  const range_year = 1 + now.getFullYear() - first.getFullYear();

  const count_per_year = new Map<string, number>();
  for (const previous_date of unique_dates) {
    const date = new Date(previous_date);
    const date_string = date.getFullYear().toString();

    const count = count_per_year.get(date_string);
    count_per_year.set(date_string, (count !== undefined ? count : 0) + 1);
  }

  const average_per_year = average([...count_per_year.values()], range_year);

  const days = Math.round(average_per_year);

  if (days < 1) {
    return i18n("less than 1 day a year", lang);
  }

  if (days === 1) return i18n("# day per year", lang, [days.toString()]);
  return i18n("# days per year", lang, [days.toString()]);
}
