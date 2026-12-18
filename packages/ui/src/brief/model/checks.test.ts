import * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { requires } from "../sections/section";
import { checks, declares } from "./checks";

const { keys } = lookup;

const read: lookup.VisitReader = () =>
  Promise.resolve({ value: [], sources: [] });
const visit = (visits: lookup.VisitReader) =>
  requires({ title: () => "Visit", items: [] }, visits, lookup.history);

const declaring = (all: ReturnType<typeof checks>, key: lookup.Key<unknown>) =>
  all.filter((check) => declares(check, key));

test("every key is declared by a check where the platform has everything", () => {
  const all = checks([visit(read)]);
  const every = Object.values(keys).flatMap((subject) =>
    Object.values<lookup.Key<unknown>>(subject),
  );
  for (const key of every) {
    expect(declaring(all, key), key.id).not.toHaveLength(0);
  }
});

test("whois comes before the certificate", () => {
  expect(
    declaring(checks([]), keys.owner.organization).map((check) => check.id),
  ).toStrictEqual(["whois", "certificate"]);
});
