import { describe, expect, test } from "vitest";
import { isFirstVisitToday, registrationAge } from "./age";

const now = new Date(2026, 5, 15, 12);

describe("registrationAge", () => {
  test.each([
    ["1 month ago", new Date(2026, 4, 15), "bad"],
    ["just under 6 months ago", new Date(2025, 11, 16), "bad"],
    ["just over 6 months ago", new Date(2025, 11, 14), "warning"],
    ["just under 1 year ago", new Date(2025, 5, 16), "warning"],
    ["just over 1 year ago", new Date(2025, 5, 14), undefined],
    ["10 years ago", new Date(2016, 5, 15), undefined],
  ])("registered %s", (_, date, expected) => {
    expect(registrationAge(date.toISOString(), now)).toBe(expected);
  });
});

describe("isFirstVisitToday", () => {
  test.each([
    ["never visited", undefined, true],
    ["earlier today", new Date(2026, 5, 15, 0, 1).toISOString(), true],
    ["yesterday", new Date(2026, 5, 14, 23, 59).toISOString(), false],
  ])("%s", (_, firstVisit, expected) => {
    expect(isFirstVisitToday(firstVisit, now)).toBe(expected);
  });
});
