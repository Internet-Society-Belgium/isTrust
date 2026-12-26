import { memory_cache } from "@/utils/cache/memory";
import { expect, test } from "vitest";
import { matches_proxy, proxy_patterns } from "./proxy";

const cache = memory_cache();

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
