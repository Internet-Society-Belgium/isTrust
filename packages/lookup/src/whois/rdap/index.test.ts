import { expect, test } from "vitest";
import { rdap_link_kind } from ".";

test.each([
  ["service", "https://www.gandi.net/", "website"],
  ["about", "https://www.gandi.net/about", "website"],
  ["terms-of-service", "https://www.gandi.net/terms", undefined],
  ["help", "https://help.gandi.net/", undefined],
  ["self", "https://rdap.gandi.net/entity/81", undefined],
  [undefined, "https://www.gandi.net/", "website"],
  ["related", "https://www.gandi.net/contact", "service"],
] as const)("rel %s on %s is a %s link", (rel, href, kind) => {
  expect(rdap_link_kind(rel, href)).toBe(kind);
});
