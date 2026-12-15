import * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { checks_for, declares, keep } from "./checks";
import { views } from "./views";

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

test("every key a view shows is declared by a check", () => {
  for (const key of Object.values(views).flatMap((view) =>
    Object.values<lookup.Key<unknown>>(view),
  )) {
    expect(
      checks_for(extension).some((check) => declares(check, key)),
      key.id,
    ).toBe(true);
  }
});

test("history runs only where the platform gives the visits", () => {
  const history = (env: lookup.Env) =>
    checks_for(env).filter((check) => declares(check, views.visit.history));

  expect(history(extension)).toHaveLength(1);
  expect(history(website)).toHaveLength(0);
});

test("whois comes before the certificate", () => {
  expect(
    checks_for(website)
      .filter((check) => declares(check, views.owner.organization))
      .map((check) => check.id),
  ).toStrictEqual(["whois", "certificate"]);
});

test("findings that did not change keep their identity", () => {
  const { organization } = lookup.keys.owner;
  const whois = lookup.findings([
    organization,
    [
      { value: "Same", sources: [{ organization: "RDAP", links: [] }] },
      { value: "Joined", sources: [{ organization: "RDAP", links: [] }] },
    ],
  ]);
  const certificate = lookup.findings([
    organization,
    [
      { value: "Joined", sources: [{ organization: "CA", links: [] }] },
      { value: "New", sources: [{ organization: "CA", links: [] }] },
    ],
  ]);

  const before = lookup.merge(whois);
  const after = keep(before, lookup.merge(whois, certificate));

  const [same, joined] = before.get(organization);
  expect(after.get(organization).map(({ value }) => value)).toStrictEqual([
    "Same",
    "Joined",
    "New",
  ]);
  expect(after.get(organization)[0]).toBe(same);
  expect(after.get(organization)[1]).not.toBe(joined);
  expect(after.get(organization)[1]?.sources).toHaveLength(2);
});
