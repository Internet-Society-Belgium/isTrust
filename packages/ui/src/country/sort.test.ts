import * as core from "@istrust/core";
import { expect, test } from "vitest";
import { sort_countries } from "./sort";

const country = (value: string, verified?: boolean): core.Finding<string> => ({
  value,
  sources: [],
  verified,
});

test("puts verified countries first, then unverified, then the proxy's", () => {
  const countries = [
    country("US"),
    country("PA"),
    country("BE", true),
    country("FR"),
    country("DE", true),
  ];
  expect(sort_countries(countries, ["PA"])?.map((c) => c.value)).toEqual([
    "BE",
    "DE",
    "US",
    "FR",
    "PA",
  ]);
});

test("puts a verified proxy country last", () => {
  const countries = [country("PA", true), country("US")];
  expect(sort_countries(countries, ["PA"])?.map((c) => c.value)).toEqual([
    "US",
    "PA",
  ]);
});

test("doesn't change the input", () => {
  const countries = [country("US"), country("BE", true)];
  sort_countries(countries, []);
  expect(countries.map((c) => c.value)).toEqual(["US", "BE"]);
});

test("returns undefined when there are no countries", () => {
  expect(sort_countries(undefined, [])).toBeUndefined();
});
