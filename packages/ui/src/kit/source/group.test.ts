import { expect, test } from "vitest";
import { link_label, split_sources } from "./group";

const CA = {
  organization: "CA",
  links: [],
  verification: "legitimacy" as const,
  verifier: "ca" as const,
};
const REGISTRY = { organization: "Registry", links: [] };
const REGISTRAR = { organization: "Registrar", links: [] };

test("an owner claim splits the verifying sources from the others", () => {
  expect(split_sources([REGISTRY, CA, REGISTRAR], true)).toStrictEqual({
    verified: [CA],
    others: [REGISTRY, REGISTRAR],
  });
});

test("other findings never show a verification", () => {
  expect(split_sources([CA, REGISTRY], false)).toStrictEqual({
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
