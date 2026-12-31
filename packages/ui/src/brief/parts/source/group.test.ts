import type * as lookup from "@istrust/lookup";
import { expect, test } from "vitest";
import { by_kind, link_label, split_sources } from "./group";

const CA = {
  organization: "CA",
  links: [] as lookup.Link[],
  verification: "legitimacy" as const,
};
const REGISTRY = { organization: "Registry", links: [] };
const REGISTRAR = { organization: "Registrar", links: [] };

test("the sources `verified` accepts come apart from the others", () => {
  const verified = (source: typeof CA | typeof REGISTRY) => source === CA;
  expect(split_sources([REGISTRY, CA, REGISTRAR], verified)).toStrictEqual({
    verified: [CA],
    others: [REGISTRY, REGISTRAR],
  });
});

test("one organization shows once, with every link, verified if any is", () => {
  const link = (href: string) => ({ href, kind: "record" as const });
  const today = { ...CA, links: [link("https://ca.example/1")] };
  const older = { ...CA, links: [link("https://ca.example/2")] };
  const again = {
    ...CA,
    organization: "ca",
    links: [link("https://ca.example/1")],
  };
  const verified = (source: lookup.Source) => source === today;
  expect(
    split_sources<lookup.Source>([older, today, again, REGISTRY], verified),
  ).toStrictEqual({
    verified: [
      {
        ...CA,
        links: [link("https://ca.example/1"), link("https://ca.example/2")],
      },
    ],
    others: [REGISTRY],
  });
  expect(split_sources([older, again])).toStrictEqual({
    verified: [],
    others: [
      {
        ...CA,
        links: [link("https://ca.example/2"), link("https://ca.example/1")],
      },
    ],
  });
});

test("without `verified`, every source is another", () => {
  expect(split_sources([CA, REGISTRY])).toStrictEqual({
    verified: [],
    others: [CA, REGISTRY],
  });
});

test("a link shows as its short address", () => {
  expect(link_label("https://www.dnsbelgium.be/")).toBe("dnsbelgium.be");
  expect(link_label("https://quad9.net/service/threat-blocking/")).toBe(
    "quad9.net/service/threat-blocking",
  );
});

test("a source's links come most telling kind first, the same kind in order", () => {
  const link = (kind: lookup.LinkKind, n: number) => ({
    href: `https://example.org/${n.toString()}`,
    kind,
  });
  const links = [
    link("website", 1),
    link("data", 2),
    link("record", 3),
    link("service", 4),
    link("data", 5),
  ];
  expect(by_kind(links)).toStrictEqual([
    links[2],
    links[1],
    links[4],
    links[3],
    links[0],
  ]);
});
