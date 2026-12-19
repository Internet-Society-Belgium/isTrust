import { expect, test, vi } from "vitest";
import { findings } from "../check";
import { keys } from "../keys";
import { test_cache } from "../test_cache";
import { label_owner } from "./labels";

const name = (value: string) => ({ value, sources: [] });
const ids = (finding: { labels?: { id: string }[] }) =>
  finding.labels?.map(({ id }) => id);

test("labels a privacy organization", async () => {
  const found = await label_owner(
    findings([keys.owner.organization, [name("REDACTED FOR PRIVACY")]]),
    test_cache(),
  );

  const [organization] = found.get(keys.owner.organization);
  expect(ids(organization)).toStrictEqual(["privacy"]);
  expect(organization.labels?.[0].source.organization).toBe("isTrust");
});

test("labels proxy organizations and individuals", async () => {
  const found = await label_owner(
    findings(
      [keys.owner.organization, [name("Domains By Proxy, LLC"), name("Acme")]],
      [keys.owner.individual, [name("Domains By Proxy, LLC")]],
    ),
    test_cache(["Domains By Proxy"]),
  );

  expect(found.get(keys.owner.organization).map(ids)).toStrictEqual([
    ["proxy"],
    undefined,
  ]);
  expect(found.get(keys.owner.individual).map(ids)).toStrictEqual([["proxy"]]);
  expect(
    found.get(keys.owner.individual)[0].labels?.[0].source.organization,
  ).toBe("Internet Society Belgium");
});

test("never labels an individual privacy", async () => {
  const found = await label_owner(
    findings([keys.owner.individual, [name("REDACTED FOR PRIVACY")]]),
    test_cache(),
  );

  expect(ids(found.get(keys.owner.individual)[0])).toBeUndefined();
});

test("leaves keys outside owner untouched", async () => {
  const registration = keys.domain.registration;
  const value = name("Domains By Proxy");

  const found = await label_owner(
    findings(
      [registration, [value]],
      [keys.owner.country, [name("Domains By Proxy")]],
    ),
    test_cache(["Domains By Proxy"]),
  );

  expect(found.get(registration)).toStrictEqual([value]);
  expect(ids(found.get(keys.owner.country)[0])).toBeUndefined();
});

test("leaves its input unchanged", async () => {
  const input = findings([keys.owner.organization, [name("Domains By Proxy")]]);

  await label_owner(input, test_cache(["Domains By Proxy"]));

  expect(input.get(keys.owner.organization)).toStrictEqual([
    name("Domains By Proxy"),
  ]);
});

test("a bad cached proxy list labels nothing and does not throw", async () => {
  const cache = test_cache();
  await cache.set("whois_proxy", "not json");
  vi.spyOn(console, "error").mockImplementation(() => undefined);

  const found = await label_owner(
    findings([keys.owner.organization, [name("Domains By Proxy")]]),
    cache,
  );

  expect(ids(found.get(keys.owner.organization)[0])).toBeUndefined();
});
