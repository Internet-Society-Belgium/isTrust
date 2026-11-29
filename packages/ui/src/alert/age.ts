/** "bad" if registered less than 6 months before `now`, "warning" if less than 1 year. */
export function registrationAge(
  date: string,
  now: Date,
): "bad" | "warning" | undefined {
  const time = new Date(date).getTime();

  if (time > new Date(now).setMonth(now.getMonth() - 6)) return "bad";
  if (time > new Date(now).setFullYear(now.getFullYear() - 1)) return "warning";
  return undefined;
}

export function isFirstVisitToday(firstVisit: string | undefined, now: Date) {
  return (
    firstVisit === undefined ||
    new Date(firstVisit).toDateString() === now.toDateString()
  );
}
