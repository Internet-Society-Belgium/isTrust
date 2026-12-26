import { requires } from "@/brief/sections/section";
import * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { checks } from "./checks";

const { keys } = lookup;

const read: lookup.VisitReader = {
  browser: "Firefox",
  read: () => Promise.resolve([]),
};
const visit = (visits: lookup.VisitReader) =>
  requires({ title: () => "Visit", items: [] }, visits, lookup.history);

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
