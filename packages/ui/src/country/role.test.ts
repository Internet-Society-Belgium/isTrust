import i18n from "@istrust/i18n";
import { expect, test } from "vitest";
import { role_line } from "./role";

test.each([
  [["office"], "Has an office in this country"],
  [["incorporated"], "Is incorporated in this country"],
  [
    ["incorporated", "office"],
    "Has an office and is incorporated in this country",
  ],
] as const)("names the roles %j", (roles, line) => {
  expect(role_line([...roles], "en")).toBe(i18n(line, "en"));
});

test.each([[undefined], [[]], [["other"]]])(
  "has no line without a known role (%j)",
  (roles) => {
    expect(role_line(roles, "en")).toBeUndefined();
  },
);
