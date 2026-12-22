import { expect, test } from "vitest";
import { link_label, split_sources } from "./group";

const CA = {
  organization: "CA",
  links: [],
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
