import * as core from "@istrust/core";
import { expect, test } from "vitest";
import { proxy_country_codes } from "./country";

const finding = (value: string): core.Finding<string> => ({
  value,
  sources: [],
});

const whois = (owners: {
  organizations?: string[];
  individuals?: string[];
  countries: string[];
}): core.WHOISData => ({
  registrations: [],
  organizations: (owners.organizations ?? []).map(finding),
  individuals: (owners.individuals ?? []).map(finding),
  countries: owners.countries.map(finding),
});

const PROXIES = new Set(["Proxy Inc.", "Other Proxy Ltd"]);
const is_proxy = (name: string) => Promise.resolve(PROXIES.has(name));

test("gives the whois countries when every organization is a proxy", async () => {
  const data = whois({
    organizations: ["Proxy Inc.", "Other Proxy Ltd"],
    countries: ["PA", "IS"],
  });
  expect(await proxy_country_codes(data, undefined, is_proxy)).toEqual([
    "PA",
    "IS",
  ]);
});

test("gives none when one organization isn't a proxy", async () => {
  const data = whois({
    organizations: ["Proxy Inc.", "Owner SA"],
    countries: ["PA"],
  });
  expect(await proxy_country_codes(data, undefined, is_proxy)).toEqual([]);
});

test("checks the individuals when there is no organization", async () => {
  const proxy = whois({ individuals: ["Proxy Inc."], countries: ["PA"] });
  const owner = whois({ individuals: ["Jane Doe"], countries: ["BE"] });
  expect(await proxy_country_codes(proxy, undefined, is_proxy)).toEqual(["PA"]);
  expect(await proxy_country_codes(owner, undefined, is_proxy)).toEqual([]);
});

test("ignores the individuals when there are organizations", async () => {
  const data = whois({
    organizations: ["Proxy Inc."],
    individuals: ["Jane Doe"],
    countries: ["PA"],
  });
  expect(await proxy_country_codes(data, undefined, is_proxy)).toEqual(["PA"]);
});

test("gives none without an owner", async () => {
  const data = whois({ countries: ["PA"] });
  expect(await proxy_country_codes(data, undefined, is_proxy)).toEqual([]);
});

test("counts a failed lookup as no proxy", async () => {
  const data = whois({ organizations: ["Proxy Inc."], countries: ["PA"] });
  const failing = () => Promise.reject(new Error("list not available"));
  expect(await proxy_country_codes(data, undefined, failing)).toEqual([]);
});

test("leaves out a country a certificate gives too", async () => {
  const data = whois({
    organizations: ["Proxy Inc."],
    countries: ["PA", "US"],
  });
  expect(await proxy_country_codes(data, [finding("US")], is_proxy)).toEqual([
    "PA",
  ]);
});
