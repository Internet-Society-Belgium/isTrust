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

test("temp-mail.org", async () => {
  const data = await get_data("temp-mail.org", cache);

  expect(data).toStrictEqual({
    providers: [
      {
        sources: [
          {
            links: [
              {
                href: "https://github.com/disposable/disposable",
                kind: "data",
              },
            ],
            organization: "Disposable email domains",
          },
        ],
        value: "disposable_email",
      },
    ],
  } satisfies typeof data);
});
