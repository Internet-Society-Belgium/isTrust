import { RuleId, RULES, Statement } from "@istrust/rules";
import { expect, test } from "vitest";
import { BANNER_RULES, BANNERS, banners, ROWS } from "./placement";

test("every rule shows either in a banner or on a row", () => {
  const banner: string[] = [...BANNER_RULES];
  const row = Object.keys(ROWS);
  expect([...banner, ...row].sort()).toStrictEqual(Object.keys(RULES).sort());
  expect(banner.filter((rule) => row.includes(rule))).toStrictEqual([]);
  expect(Object.keys(BANNERS).sort()).toStrictEqual([...banner].sort());
});

const statement = (rule: RuleId, value: string): Statement => ({
  id: `${rule}|${value}`,
  rule,
  finding: { value, sources: [] },
});

test("banners group statements by rule, in banner order", () => {
  const legitimacy = statement("owner.verified-legitimacy", "Legit");
  const identity = statement("owner.verified-organization", "Org");
  const other = statement("owner.verified-organization", "Other");
  const person = statement("owner.verified-individual", "Jane");
  const proxy = statement("owner.proxy-organization", "Proxy");

  expect(banners([person, identity, proxy, other, legitimacy])).toStrictEqual([
    { rule: "owner.verified-legitimacy", statements: [legitimacy] },
    { rule: "owner.verified-organization", statements: [identity, other] },
    { rule: "owner.verified-individual", statements: [person] },
  ]);
});
