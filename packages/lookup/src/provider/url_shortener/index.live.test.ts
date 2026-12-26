import { memory_cache } from "@/utils/cache/memory";
import { expect, test } from "vitest";
import { get_data } from ".";

const cache = memory_cache();

test("bit.ly", async () => {
  const data = await get_data("bit.ly", cache);

  expect(data).toStrictEqual({
    providers: [
      {
        sources: [
          {
            links: [
              {
                href: "https://github.com/hagezi/dns-blocklists",
                kind: "data",
              },
            ],
            organization: "HaGeZi's Blocklist URL Shortener",
          },
        ],
        value: "url_shortener",
      },
    ],
  } satisfies typeof data);
});
