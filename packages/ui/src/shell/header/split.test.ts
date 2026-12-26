import { expect, test } from "vitest";
import { split_domain } from "./split";

test("the subdomain is what comes before the effective domain", () => {
  expect(
    split_domain({ absolute: "www.example.co.uk", effective: "example.co.uk" }),
  ).toStrictEqual({ subdomain: "www.", effective: "example.co.uk" });
});

test("an effective domain alone has no subdomain", () => {
  expect(
    split_domain({ absolute: "example.org", effective: "example.org" }),
  ).toStrictEqual({ subdomain: "", effective: "example.org" });
});

test("a dot in the effective domain is a dot, not any character", () => {
  expect(
    split_domain({ absolute: "aexamplexorg", effective: "example.org" }),
  ).toStrictEqual({ subdomain: "", effective: "example.org" });
});
