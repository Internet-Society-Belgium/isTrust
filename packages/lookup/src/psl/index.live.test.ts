import { memory_cache } from "@/utils/cache/memory";
import { expect, test } from "vitest";
import { get_effective_domain } from ".";

const cache = memory_cache();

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
