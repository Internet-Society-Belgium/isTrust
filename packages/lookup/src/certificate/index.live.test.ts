import { expect, test } from "vitest";
import { get_data } from ".";

test("istrust.org", async () => {
  const data = await get_data("istrust.org", true);

  expect(data).toStrictEqual({
    countries: [],
    individuals: [],
    organizations: [],
  } satisfies typeof data);
});

test("icann.org", async () => {
  const data = await get_data("icann.org", true);

  expect(data).toStrictEqual({
    countries: [
      {
        sources: [
          {
            country: "GB",
            links: [],
            organization: "Sectigo Limited",
            verification: "identity",
            verifier: "ca",
          },
        ],
        value: "US",
      },
    ],
    individuals: [],
    organizations: [
      {
        sources: [
          {
            country: "GB",
            links: [],
            organization: "Sectigo Limited",
            verification: "identity",
            verifier: "ca",
          },
        ],
        value: "Internet Corporation For Assigned Names and Numbers",
      },
    ],
  } satisfies typeof data);
});

test("digicert.com", async () => {
  const data = await get_data("digicert.com", true);

  expect(data).toStrictEqual({
    countries: [
      {
        value: "US",
        sources: [
          {
            country: "US",
            links: [],
            organization: "DigiCert Inc",
            verification: "legitimacy",
            verifier: "ca",
          },
        ],
      },
    ],
    individuals: [],
    organizations: [
      {
        value: "DigiCert, Inc.",
        sources: [
          {
            country: "US",
            links: [],
            organization: "DigiCert Inc",
            verification: "legitimacy",
            verifier: "ca",
          },
        ],
      },
    ],
  } satisfies typeof data);
});

test("google.com", async () => {
  const data = await get_data("google.com", true);

  expect(data).toStrictEqual({
    countries: [],
    individuals: [],
    organizations: [],
  } satisfies typeof data);
});
