import { expect, test } from "vitest";
import { get_data } from ".";

test("istrust.org", async () => {
  const data = await get_data("istrust.org");

  expect(data).toStrictEqual({
    blocked: {
      sources: [
        {
          country: "CH",
          links: [
            {
              href: "https://quad9.net/service/threat-blocking/",
              kind: "service",
            },
          ],
          organization: "Quad9",
        },
      ],
      value: false,
    },
  } satisfies typeof data);
});
