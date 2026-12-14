import { expect, test, vi } from "vitest";
import { findings, key } from "../check";
import { test_cache } from "../test_cache";
import { Finding } from "../type";
import { OWNER } from "./keys";
import { label_owner } from "./labels";

const name = (value: string) => ({ value, sources: [] });
const ids = (finding: { labels?: { id: string }[] }) =>
  finding.labels?.map(({ id }) => id);

test("labels a privacy organization", async () => {
  const found = await label_owner(
    findings([OWNER.organization, [name("REDACTED FOR PRIVACY")]]),
    test_cache(),
  );

  const [organization] = found.get(OWNER.organization);
  expect(ids(organization)).toStrictEqual(["privacy"]);
  expect(organization.labels?.[0].source.organization).toBe("isTrust");
});

test("labels proxy organizations and individuals", async () => {
  const found = await label_owner(
    findings(
      [OWNER.organization, [name("Domains By Proxy, LLC"), name("Acme")]],
      [OWNER.individual, [name("Domains By Proxy, LLC")]],
    ),
    test_cache(["Domains By Proxy"]),
  );

  expect(found.get(OWNER.organization).map(ids)).toStrictEqual([
    ["proxy"],
    undefined,
  ]);
  expect(found.get(OWNER.individual).map(ids)).toStrictEqual([["proxy"]]);
  expect(found.get(OWNER.individual)[0].labels?.[0].source.organization).toBe(
    "Internet Society Belgium",
  );
});

test("never labels an individual privacy", async () => {
  const found = await label_owner(
    findings([OWNER.individual, [name("REDACTED FOR PRIVACY")]]),
    test_cache(),
  );

  expect(ids(found.get(OWNER.individual)[0])).toBeUndefined();
});

test("leaves keys outside owner untouched", async () => {
  const registration = key<Finding<string>, "domain">(
    "domain.registration",
    "domain",
  );
  const value = name("Domains By Proxy");

  const found = await label_owner(
    findings(
      [registration, [value]],
      [OWNER.country, [name("Domains By Proxy")]],
    ),
    test_cache(["Domains By Proxy"]),
  );

  expect(found.get(registration)).toStrictEqual([value]);
  expect(ids(found.get(OWNER.country)[0])).toBeUndefined();
});

test("leaves its input unchanged", async () => {
  const input = findings([OWNER.organization, [name("Domains By Proxy")]]);

  await label_owner(input, test_cache(["Domains By Proxy"]));

  expect(input.get(OWNER.organization)).toStrictEqual([
    name("Domains By Proxy"),
  ]);
});

test("a bad cached proxy list labels nothing and does not throw", async () => {
  const cache = test_cache();
  await cache.set("whois_proxy", "not json");
  vi.spyOn(console, "error").mockImplementation(() => undefined);

  const found = await label_owner(
    findings([OWNER.organization, [name("Domains By Proxy")]]),
    cache,
  );

  expect(ids(found.get(OWNER.organization)[0])).toBeUndefined();
});
