import { memory_cache } from "@/utils/cache/memory";
import { expect, test } from "vitest";
import { get_data } from ".";

const cache = memory_cache();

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
