import * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { unavailable_error, type BriefEnv } from "../model/env";
import { checks, requires, type AnyCheck, type Section } from "./section";

const { keys } = lookup;

const cache: lookup.Cache = {
  get: () => Promise.resolve(undefined),
  set: () => Promise.resolve(),
  clear: () => Promise.resolve(),
};
const needs_extension = unavailable_error(
  "Only available in the extension",
  "#_get",
);
const read: lookup.VisitReader = () =>
  Promise.resolve({ value: [], sources: [] });
const visit = (visits: lookup.VisitReader | typeof needs_extension) =>
  requires({ title: () => "Visit", items: [] }, visits, lookup.history);

const declaring = (all: AnyCheck[], key: lookup.Key<unknown>) =>
  all.filter((check) =>
    Object.values(check.keys).some(({ id }) => id === key.id),
  );

test("every key is declared by a check where the platform has everything", () => {
  const all = checks([visit(read)]);
  const every = Object.values(keys).flatMap((subject) =>
    Object.values<lookup.Key<unknown>>(subject),
  );
  for (const key of every) {
    expect(declaring(all, key), key.id).not.toHaveLength(0);
  }
});

test("given what it needs, a section brings its check", () => {
  const section = visit(read);

  expect(section.unavailable).toBeUndefined();
  expect(checks([section]).map((check) => check.id)).toContain("history");
});

test("given the reason, a section has no check and gives the reason", () => {
  const section: Section = visit(needs_extension);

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

test("whois comes before the certificate", () => {
  expect(
    declaring(checks([]), keys.owner.organization).map((check) => check.id),
  ).toStrictEqual(["whois", "certificate"]);
});
