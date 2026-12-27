import { requires } from "@/brief/sections/section";
import {
  unavailable_error,
  type UnavailableError,
} from "@/shell/issue/unavailable";
import * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { checks } from "./checks";

const { keys } = lookup;

const read: lookup.VisitReader = {
  browser: "Firefox",
  read: () => Promise.resolve([]),
};
const visit = (visits: lookup.VisitReader | UnavailableError) =>
  requires({ title: () => "Visit", items: [] }, visits, lookup.history);
const needs_extension = unavailable_error(
  "Only available in the extension",
  "#_get",
);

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

test("every key is declared by a check where the app has everything", () => {
  const declared = checks([visit(read)]).flatMap((check) =>
    Object.values(check.keys).map(({ id }) => id),
  );
  const every = Object.values(keys).flatMap((subject) =>
    Object.values<lookup.Key<unknown>>(subject),
  );
  for (const key of every) {
    expect(declared, key.id).toContain(key.id);
  }
});
