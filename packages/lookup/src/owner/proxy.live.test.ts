import { expect, test } from "vitest";
import { Cache } from "../type";
import { matches_proxy, proxy_patterns } from "./proxy";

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

test(" Domains by Proxy, LLC ", async () => {
  const proxy = matches_proxy(
    " Domains by Proxy, LLC ",
    await proxy_patterns(cache),
  );

  expect(proxy).toStrictEqual(true);
});

test("Domains By Proxy, LLC", async () => {
  const proxy = matches_proxy(
    "Domains By Proxy, LLC",
    await proxy_patterns(cache),
  );

  expect(proxy).toStrictEqual(true);
});

test("Registrant of domain.tld", async () => {
  const proxy = matches_proxy(
    "Registrant of domain.tld",
    await proxy_patterns(cache),
  );

  expect(proxy).toStrictEqual(true);
});

test("Privacy Hero Inc.", async () => {
  const proxy = matches_proxy("Privacy Hero Inc.", await proxy_patterns(cache));

  expect(proxy).toStrictEqual(true);
});

test("Privacy Hero Inc", async () => {
  const proxy = matches_proxy("Privacy Hero Inc", await proxy_patterns(cache));

  expect(proxy).toStrictEqual(false);
});
