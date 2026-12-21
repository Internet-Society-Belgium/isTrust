import * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { checks } from "../model/checks";
import {
  unavailable_error,
  type BriefEnv,
  type UnavailableError,
} from "../model/env";
import { cover, covers, requires } from "./section";

const cache: lookup.Cache = {
  get: () => Promise.resolve(undefined),
  set: () => Promise.resolve(),
  clear: () => Promise.resolve(),
};
const needs_extension = unavailable_error("Only available in the extension", {
  link: "#_get",
});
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
  expect(section.unavailable?.remedy).toEqual({ link: "#_get" });
  const ids = checks([section]).map((check) => check.id);
  expect(ids).not.toContain("history");
  expect(ids).toContain("whois");
});

test("given a reason the user can act on, a section keeps the action", () => {
  let asked = 0;
  const needs_permission = unavailable_error("Allow access to history", {
    action: () => {
      asked++;
    },
  });
  const section = visit(needs_permission);

  const remedy = section.unavailable?.remedy;
  expect(remedy !== undefined && "action" in remedy).toBe(true);
  if (remedy !== undefined && "action" in remedy) remedy.action();
  expect(asked).toBe(1);
  expect(checks([section]).map((check) => check.id)).not.toContain("history");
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

const section = { title: () => "Owner", items: [] };
const failed = (error: Error, check = "whois") =>
  ({ status: "error", error, check }) as const;

test("an item is covered by the failure of its checks, unless it has data", () => {
  const error = new Error("down");

  expect(cover(section, [failed(error)])).toMatchObject({
    error,
    check: "whois",
  });
  expect(cover(section, [failed(error), { status: "found" }])).toBeUndefined();
  expect(cover(section, [{ status: "empty" }])).toBeUndefined();
});

test("every item of a section the app lacks is covered by the reason", () => {
  expect(cover(visit(needs_extension), [])).toEqual({
    error: needs_extension,
  });
});

test("items next to each other with the same error share one cover", () => {
  const whois = { error: new Error("whois down"), check: "whois" };
  const dnssec = { error: new Error("dnssec down"), check: "dnssec" };

  expect(covers([whois, whois, whois])).toEqual([{ ...whois, from: 0, to: 2 }]);
  expect(covers([whois, dnssec])).toEqual([
    { ...whois, from: 0, to: 0 },
    { ...dnssec, from: 1, to: 1 },
  ]);
  expect(covers([whois, undefined, whois])).toEqual([
    { ...whois, from: 0, to: 0 },
    { ...whois, from: 2, to: 2 },
  ]);
  expect(covers([undefined, undefined])).toEqual([]);
});
