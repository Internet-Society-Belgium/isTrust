import * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { checks_for, declares, why_unavailable } from "./checks";

const { keys } = lookup;

const cache: lookup.Cache = {
  get: () => Promise.resolve(undefined),
  set: () => Promise.resolve(),
  clear: () => Promise.resolve(),
};
const website: lookup.Env = { cache, canBypassCORS: false };
const extension: lookup.Env = {
  cache,
  canBypassCORS: true,
  visits: () => Promise.resolve({ value: [], sources: [] }),
};

test("every key is declared by a check, so a section can show it", () => {
  const every = Object.values(keys).flatMap((subject) =>
    Object.values<lookup.Key<unknown>>(subject),
  );
  for (const key of every) {
    expect(
      checks_for(extension).some((check) => declares(check, key)),
      key.id,
    ).toBe(true);
  }
});

test("a check runs only where the platform has what it needs", () => {
  const ids = (env: lookup.Env) => checks_for(env).map((check) => check.id);

  expect(ids(extension)).toContain("history");
  expect(ids(website)).not.toContain("history");
  expect(ids(website)).toContain("whois");
});

test("the app's reason shows only when no check can find the keys", () => {
  const { history, registration } = keys.domain;
  const reasons = { history: "Only in the extension" };

  expect(why_unavailable([history], website, reasons)).toBe(reasons.history);
  expect(why_unavailable([history], website)).toBeUndefined();
  expect(why_unavailable([history], extension, reasons)).toBeUndefined();
  expect(
    why_unavailable([history, registration], website, reasons),
  ).toBeUndefined();
});

test("whois comes before the certificate", () => {
  expect(
    checks_for(website)
      .filter((check) => declares(check, keys.owner.organization))
      .map((check) => check.id),
  ).toStrictEqual(["whois", "certificate"]);
});
