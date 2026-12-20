import * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { checks } from "../model/checks";
import {
  unavailable_error,
  type BriefEnv,
  type UnavailableError,
} from "../model/env";
import { needs_extension as needs_the_extension, requires } from "./section";

const cache: lookup.Cache = {
  get: () => Promise.resolve(undefined),
  set: () => Promise.resolve(),
  clear: () => Promise.resolve(),
};
const needs_extension = unavailable_error(
  "Only available in the extension",
  "#_get",
);
const read: lookup.VisitReader = {
  browser: "Firefox",
  read: () => Promise.resolve([]),
};
const visit = (visits: lookup.VisitReader | UnavailableError) =>
  requires({ title: () => "Visit", items: [] }, visits, lookup.history);

test("given what it needs, a section brings its check", () => {
  const section = visit(read);

  expect(section.unavailable).toBeUndefined();
  expect(checks([section]).map((check) => check.id)).toContain("history");
});

test("given the reason, a section has no check and gives the reason", () => {
  const section = visit(needs_extension);

  expect(section.unavailable).toBe(needs_extension);
  expect(section.unavailable?.link).toBe("#_get");
  const ids = checks([section]).map((check) => check.id);
  expect(ids).not.toContain("history");
  expect(ids).toContain("whois");
});

test("an app must give the reader or a reason", () => {
  const website: BriefEnv = {
    lang: "en",
    cache,
    canBypassCORS: false,
    visits: needs_extension,
  };
  // @ts-expect-error: the reason is required
  const missing: BriefEnv = { lang: "en", cache, canBypassCORS: false };
  // @ts-expect-error: a plain error says nothing to the user
  const plain: BriefEnv = { ...website, visits: new Error("No history") };
  // @ts-expect-error: a text is not a reason
  const text: BriefEnv = { ...website, visits: "No history" };
  expect([website, missing, plain, text]).toHaveLength(4);
});

test("an item needs the extension only when that is why its checks failed", () => {
  const extension = Object.assign(new Error("Source require webextension"), {
    name: "FeatureRequireWebextensionError",
  });
  const failed = { status: "error", error: extension } as const;

  expect(needs_the_extension([failed])).toBe(true);
  expect(needs_the_extension([failed, { status: "empty" }])).toBe(true);
  expect(needs_the_extension([failed, { status: "found" }])).toBe(false);
  expect(needs_the_extension([failed, { status: "pending" }])).toBe(false);
  expect(
    needs_the_extension([{ status: "error", error: new Error("down") }]),
  ).toBe(false);
});
