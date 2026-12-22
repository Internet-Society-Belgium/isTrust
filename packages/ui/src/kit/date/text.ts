import i18n from "@istrust/i18n";

// A day, as in "1 Feb 2026": when a CA verified an owner, the date the rules
// compare with the registration. `day` is a day (YYYY-MM-DD), not an instant,
// so it is shown in UTC: in the user's time zone it could fall a day earlier.
export function day_text(lang: string, day: string) {
  return new Date(day).toLocaleDateString(lang, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function pastPeriod(lang: string, date: string, now: Date) {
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

  // At least 1: 30 days or more can still fall in the same calendar month.
  const month = Math.max(
    1,
    now.getMonth() -
      then.getMonth() +
      12 * (now.getFullYear() - then.getFullYear()),
  );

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

function weekNumber(date: Date) {
  // Whole days in UTC, so the time of day and DST don't move the week.
  const dayOfYear =
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      Date.UTC(date.getFullYear(), 0, 0)) /
      (24 * 60 * 60 * 1000) +
    1;

  return Math.floor(dayOfYear / 7);
}

export function frequency(lang: string, dates: string[], now: Date) {
  const unique = new Set<string>();
  for (const previousDate of dates) {
    const date = new Date(previousDate);
    unique.add(date.toDateString());
  }

  const uniqueDates = unique.values().toArray();

  const firstUniqueDate = uniqueDates.at(0);
  const first = new Date(firstUniqueDate !== undefined ? firstUniqueDate : now);

  const rangeWeek =
    1 +
    weekNumber(now) -
    weekNumber(first) +
    52 * (now.getFullYear() - first.getFullYear());

  const countPerWeek = new Map<string, number>();
  for (const previousDate of uniqueDates) {
    const date = new Date(previousDate);

    const week = weekNumber(date);

    const dateString = `${date.getFullYear().toString()}-${week.toString()}`;

    const count = countPerWeek.get(dateString);
    countPerWeek.set(dateString, (count !== undefined ? count : 0) + 1);
  }

  const averagePerWeek = average(countPerWeek.values().toArray(), rangeWeek);

  if (averagePerWeek >= 1) {
    const days = Math.round(averagePerWeek);

    if (days === 1) return i18n("# day per week", lang, [days.toString()]);
    return i18n("# days per week", lang, [days.toString()]);
  }

  const rangeMonth =
    1 +
    now.getMonth() -
    first.getMonth() +
    12 * (now.getFullYear() - first.getFullYear());

  const countPerMonth = new Map<string, number>();
  for (const previousDate of uniqueDates) {
    const date = new Date(previousDate);
    const dateString = `${date.getFullYear().toString()}-${date.getMonth().toString()}`;

    const count = countPerMonth.get(dateString);
    countPerMonth.set(dateString, (count !== undefined ? count : 0) + 1);
  }

  const averagePerMonth = average(countPerMonth.values().toArray(), rangeMonth);

  if (averagePerMonth >= 1) {
    const days = Math.round(averagePerMonth);

    if (days === 1) return i18n("# day per month", lang, [days.toString()]);
    return i18n("# days per month", lang, [days.toString()]);
  }

  const rangeYear = 1 + now.getFullYear() - first.getFullYear();

  const countPerYear = new Map<string, number>();
  for (const previousDate of uniqueDates) {
    const date = new Date(previousDate);
    const dateString = date.getFullYear().toString();

    const count = countPerYear.get(dateString);
    countPerYear.set(dateString, (count !== undefined ? count : 0) + 1);
  }

  const averagePerYear = average(countPerYear.values().toArray(), rangeYear);

  const days = Math.round(averagePerYear);

  if (days < 1) {
    return i18n("less than 1 day a year", lang);
  }

  if (days === 1) return i18n("# day per year", lang, [days.toString()]);
  return i18n("# days per year", lang, [days.toString()]);
}
