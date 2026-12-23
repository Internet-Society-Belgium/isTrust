import { expect, test } from "vitest";
import { get_data } from ".";
import { Cache } from "../../type";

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
