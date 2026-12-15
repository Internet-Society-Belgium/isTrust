import * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { keep } from "./keep";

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
