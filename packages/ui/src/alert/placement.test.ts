import * as lookup from "@istrust/lookup";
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

const statement = (
  rule: RuleId,
  value: string,
  params: Record<string, string> = {},
): Statement => ({
  id: `${rule}|${value}`,
  rule,
  params,
  key: lookup.OWNER.organization,
  value,
});

test("banners group statements by rule and level", () => {
  const legitimacy = statement("owner.verified-organization", "Legit", {
    level: "legitimacy",
  });
  const identity = statement("owner.verified-organization", "Org", {
    level: "identity",
  });
  const other = statement("owner.verified-organization", "Other", {
    level: "identity",
  });
  const person = statement("owner.verified-individual", "Jane", {
    level: "identity",
  });
  const proxy = statement("owner.proxy-organization", "Proxy");

  expect(banners([person, identity, proxy, other, legitimacy])).toStrictEqual([
    {
      rule: "owner.verified-organization",
      params: { level: "legitimacy" },
      statements: [legitimacy],
    },
    {
      rule: "owner.verified-organization",
      params: { level: "identity" },
      statements: [identity, other],
    },
    {
      rule: "owner.verified-individual",
      params: { level: "identity" },
      statements: [person],
    },
  ]);
});
