import { expect, test } from "vitest";
import type { WHOISData } from "../type";
import * as fixtures from "./fixtures";
import { improve_data } from "./index";
import { validate_rdap_result } from "./type";

function improve_fixture(fixture: unknown) {
  const data: WHOISData = {
    registrations: [],
    individuals: [],
    organizations: [],
    countries: [],
  };
  improve_data(data, validate_rdap_result(fixture));
  return data;
}

test.each([
  ["namecheap", fixtures.NAMECHEAP, ["US"]],
  ["bankofamerica", fixtures.BANKOFAMERICA, ["US"]],
  ["istrust", fixtures.ISTRUST, ["BE"]],
  ["github, no owner", fixtures.GITHUB, ["US"]],
  ["placeholder cc is dropped", fixtures.CC_REDACTED, []],
  ["country name in the label", fixtures.LABEL_UNITED_STATES, ["US"]],
  [
    "placeholder cc falls back to the label",
    fixtures.CC_REDACTED_LABEL_BELGIUM,
    ["BE"],
  ],
])("improve_data countries: %s", (_, fixture, expected) => {
  expect(improve_fixture(fixture).countries.map((c) => c.value)).toStrictEqual(
    expected,
  );
});

test("improve_data countries: registrant country is an office", () => {
  expect(improve_fixture(fixtures.GITHUB).countries[0]?.meta).toStrictEqual([
    "office",
  ]);
});
