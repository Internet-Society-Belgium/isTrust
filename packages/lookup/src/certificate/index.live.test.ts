import { expect, test } from "vitest";
import { get_data } from ".";

// Certificates are issued and sources answer in any order, so these check the
// stable facts: the owner's name and each source's verification, not every
// certificate.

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

  expect(data.individuals).toStrictEqual([]);
  expect(data.countries.map(({ value }) => value)).toStrictEqual(["US"]);
  expect(data.organizations.map(({ value }) => value)).toStrictEqual([
    "Internet Corporation For Assigned Names and Numbers",
  ]);
  for (const { sources } of [...data.countries, ...data.organizations]) {
    for (const source of sources) {
      expect(source).toMatchObject({
        organization: "Sectigo Limited",
        country: "GB",
        verification: "identity",
      });
    }
  }
});

test("digicert.com", async () => {
  const data = await get_data("digicert.com", true);

  expect(data.individuals).toStrictEqual([]);
  expect(data.countries.map(({ value }) => value)).toStrictEqual(["US"]);
  expect(data.organizations.map(({ value }) => value)).toStrictEqual([
    "DigiCert, Inc.",
  ]);
  for (const { sources } of [...data.countries, ...data.organizations]) {
    for (const source of sources) {
      expect(source.organization).toMatch(/^DigiCert/);
      expect(source).toMatchObject({
        country: "US",
        verification: "legitimacy",
      });
    }
  }
});

// google.com has hundreds of thousands of certificates: listing them takes
// more than 10 minutes.
test("google.com", { timeout: 20 * 60 * 1000 }, async () => {
  const data = await get_data("google.com", true);

  expect(data).toStrictEqual({
    countries: [],
    individuals: [],
    organizations: [],
  } satisfies typeof data);
});
