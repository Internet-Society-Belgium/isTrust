import * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { checks_for, declares, unavailable } from "./checks";
import { lookup_env, unavailable_error, type BriefEnv } from "./env";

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
const website: BriefEnv = {
  lang: "en",
  cache,
  canBypassCORS: false,
  visits: needs_extension,
};
const extension: BriefEnv = {
  lang: "en",
  cache,
  canBypassCORS: true,
  visits: () => Promise.resolve({ value: [], sources: [] }),
};
const no_history: BriefEnv = {
  ...extension,
  visits: unavailable_error("Browser doesn't share history"),
};

test("every key is declared by a check, so a section can show it", () => {
  const every = Object.values(keys).flatMap((subject) =>
    Object.values<lookup.Key<unknown>>(subject),
  );
  for (const key of every) {
    expect(
      checks_for(lookup_env(extension)).some((check) => declares(check, key)),
      key.id,
    ).toBe(true);
  }
});

test("a check runs only where the platform has what it needs", () => {
  const ids = (env: BriefEnv) =>
    checks_for(lookup_env(env)).map((check) => check.id);

  expect(ids(extension)).toContain("history");
  expect(ids(website)).not.toContain("history");
  expect(ids(website)).toContain("whois");
});

test("keys are unavailable only when no check can find them", () => {
  const { history, registration } = keys.domain;

  expect(unavailable([history], extension)).toBeUndefined();
  expect(unavailable([history, registration], website)).toBeUndefined();
});

test("an unavailable key gives the reason the app gave", () => {
  const { history } = keys.domain;

  expect(unavailable([history], website)).toBe(needs_extension);
  expect(unavailable([history], website)?.link).toBe("#_get");
  expect(unavailable([history], no_history)?.description).toBe(
    "Browser doesn't share history",
  );
  expect(unavailable([history], no_history)?.link).toBeUndefined();
});

test("the checks never see the reason", () => {
  expect(lookup_env(website).visits).toBeUndefined();
  expect(lookup_env(extension).visits).toBe(extension.visits);
});

test("an app must give the reader or a reason", () => {
  // @ts-expect-error: the reason is required
  const missing: BriefEnv = { lang: "en", cache, canBypassCORS: false };
  // @ts-expect-error: a plain error says nothing to the user
  const plain: BriefEnv = { ...website, visits: new Error("No history") };
  // @ts-expect-error: a text is not a reason
  const text: BriefEnv = { ...website, visits: "No history" };
  // @ts-expect-error: the description must be a translation key
  unavailable_error("No history here");
  expect([missing, plain, text]).toHaveLength(3);
});

test("whois comes before the certificate", () => {
  expect(
    checks_for(lookup_env(website))
      .filter((check) => declares(check, keys.owner.organization))
      .map((check) => check.id),
  ).toStrictEqual(["whois", "certificate"]);
});
