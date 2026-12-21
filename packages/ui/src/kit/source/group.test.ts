import { expect, test } from "vitest";
import { group_sources, link_label } from "./group";

const CA = {
  organization: "CA",
  links: [],
  verification: "legitimacy" as const,
  verifier: "ca" as const,
};
const REGISTRY = { organization: "Registry", links: [] };
const REGISTRAR = { organization: "Registrar", links: [] };

test("an owner claim lists the verifying sources first", () => {
  expect(group_sources([REGISTRY, CA, REGISTRAR], true)).toStrictEqual([
    { heading: "Verified by", verified: true, sources: [CA] },
    {
      heading: "Same in other sources",
      verified: false,
      sources: [REGISTRY, REGISTRAR],
    },
  ]);
});

test("an owner claim verified by every source has one group", () => {
  expect(group_sources([CA], true)).toStrictEqual([
    { heading: "Verified by", verified: true, sources: [CA] },
  ]);
});

test("an unverified owner claim names its sources", () => {
  expect(group_sources([REGISTRY], true)).toStrictEqual([
    { heading: "Source", verified: false, sources: [REGISTRY] },
  ]);
  expect(group_sources([REGISTRY, REGISTRAR], true)).toStrictEqual([
    { heading: "Sources", verified: false, sources: [REGISTRY, REGISTRAR] },
  ]);
});

test("other findings never show a verification", () => {
  expect(group_sources([CA, REGISTRY], false)).toStrictEqual([
    { heading: "Sources", verified: false, sources: [CA, REGISTRY] },
  ]);
});

test("no sources, no groups", () => {
  expect(group_sources([], true)).toStrictEqual([]);
});

test("a link shows as its short address", () => {
  expect(link_label("https://www.dnsbelgium.be/")).toBe("dnsbelgium.be");
  expect(link_label("https://quad9.net/service/threat-blocking/")).toBe(
    "quad9.net/service/threat-blocking",
  );
});
