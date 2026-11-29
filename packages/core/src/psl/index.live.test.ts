import { expect, test } from "vitest";
import { get_effective_domain } from ".";
import { memory_cache } from "../../vitest.cache";

const cache = memory_cache();

test("en.wikipedia.org", async () => {
  const eDomain = await get_effective_domain("en.wikipedia.org", cache);

  expect(eDomain).toStrictEqual("wikipedia.org");
});

test("d-5bnjadnof8.execute-api.eu-west-3.amazonaws.com", async () => {
  const eDomain = await get_effective_domain(
    "d-5bnjadnof8.execute-api.eu-west-3.amazonaws.com",
    cache,
  );

  expect(eDomain).toStrictEqual(
    "d-5bnjadnof8.execute-api.eu-west-3.amazonaws.com",
  );
});
