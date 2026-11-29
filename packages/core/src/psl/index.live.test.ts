import { expect, test } from "vitest";
import { get_effective_domain } from ".";
import { Cache } from "../type";

/* eslint-disable @typescript-eslint/require-await */
let store: Record<string, string> = {};
const cache: Cache = {
  set: async (key: string, value: string) => {
    store[key] = value;
  },
  get: async (key: string) => store[key],
  clear: async () => {
    store = {};
  },
};

test("en.wikipedia.org", async () => {
  const effectiveDomain = await get_effective_domain("en.wikipedia.org", cache);

  expect(effectiveDomain).toStrictEqual("wikipedia.org");
});

test("d-5bnjadnof8.execute-api.eu-west-3.amazonaws.com", async () => {
  const effectiveDomain = await get_effective_domain(
    "d-5bnjadnof8.execute-api.eu-west-3.amazonaws.com",
    cache,
  );

  expect(effectiveDomain).toStrictEqual(
    "d-5bnjadnof8.execute-api.eu-west-3.amazonaws.com",
  );
});
