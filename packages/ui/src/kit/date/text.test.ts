import i18n from "@istrust/i18n";
import { afterEach, describe, expect, test, vi } from "vitest";
import { day_text, frequency, pastPeriod } from "./text";

const now = new Date(2026, 5, 15, 12);

function ago(ms: number) {
  return new Date(now.getTime() - ms).toISOString();
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("pastPeriod", () => {
  test.each([
    ["now", 0, i18n("now", "en")],
    ["1 minute", MINUTE, i18n("# minute ago", "en", ["1"])],
    ["minutes", 5 * MINUTE, i18n("# minutes ago", "en", ["5"])],
    ["1 hour", HOUR, i18n("# hour ago", "en", ["1"])],
    ["hours", 3 * HOUR, i18n("# hours ago", "en", ["3"])],
    ["1 day", DAY, i18n("# day ago", "en", ["1"])],
    ["days", 5 * DAY, i18n("# days ago", "en", ["5"])],
  ])("%s", (_, ms, expected) => {
    expect(pastPeriod("en", ago(ms), now)).toBe(expected);
  });

  test.each([
    ["1 month", new Date(2026, 4, 10), i18n("# month ago", "en", ["1"])],
    ["months", new Date(2026, 2, 15), i18n("# months ago", "en", ["3"])],
    ["1 year", new Date(2025, 5, 1), i18n("# year ago", "en", ["1"])],
    ["years", new Date(2024, 5, 15), i18n("# years ago", "en", ["2"])],
  ])("%s", (_, date, expected) => {
    expect(pastPeriod("en", date.toISOString(), now)).toBe(expected);
  });

  test("30 days ago within the same month", () => {
    expect(
      pastPeriod(
        "en",
        new Date(2026, 0, 1, 12).toISOString(),
        new Date(2026, 0, 31, 12),
      ),
    ).toBe(i18n("# month ago", "en", ["1"]));
  });

  test("a date in the future reads like the past", () => {
    expect(pastPeriod("en", ago(-5 * MINUTE), now)).toBe(
      i18n("# minutes ago", "en", ["5"]),
    );
  });
});

describe("frequency", () => {
  function everyDay(days: number, step = 1) {
    return Array.from({ length: days }, (_, i) =>
      ago((days - 1 - i) * step * DAY),
    );
  }

  test("no visits", () => {
    expect(frequency("en", [], now)).toBe(i18n("less than 1 day a year", "en"));
  });

  test("every day", () => {
    expect(frequency("en", everyDay(28), now)).toBe(
      i18n("# days per week", "en", ["7"]),
    );
  });

  test.each([0, 12, 23])("every day, with now at %i:00", (hour) => {
    const late = new Date(2026, 5, 15, hour);
    const dates = Array.from({ length: 28 }, (_, i) =>
      new Date(late.getTime() - (27 - i) * DAY).toISOString(),
    );
    expect(frequency("en", dates, late)).toBe(
      i18n("# days per week", "en", ["7"]),
    );
  });

  test("several visits on the same day count once", () => {
    const today = now.toISOString();
    expect(frequency("en", [today, today, today], now)).toBe(
      frequency("en", [today], now),
    );
  });

  test("every week", () => {
    expect(frequency("en", everyDay(8, 7), now)).toBe(
      i18n("# day per week", "en", ["1"]),
    );
  });

  test("every month", () => {
    const dates = [0, 1, 2, 3, 4, 5].map((m) =>
      new Date(2026, m, 3).toISOString(),
    );
    expect(frequency("en", dates, now)).toBe(
      i18n("# day per month", "en", ["1"]),
    );
  });

  test("once a year", () => {
    const dates = [2023, 2024, 2025, 2026].map((y) =>
      new Date(y, 0, 3).toISOString(),
    );
    expect(frequency("en", dates, now)).toBe(
      i18n("# day per year", "en", ["1"]),
    );
  });

  test("less than once a year", () => {
    const dates = [2016, 2026].map((y) => new Date(y, 0, 3).toISOString());
    expect(frequency("en", dates, now)).toBe(
      i18n("less than 1 day a year", "en"),
    );
  });
});

describe("day_text", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test.each(["UTC", "America/Los_Angeles", "Asia/Tokyo"])(
    "shows the same day in %s",
    (zone) => {
      vi.stubEnv("TZ", zone);
      expect(day_text("en", "2024-05-01")).toBe("May 1, 2024");
    },
  );
});
