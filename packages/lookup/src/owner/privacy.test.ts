import { expect, test } from "vitest";
import { is_privacy } from "./privacy";

test("Redacted for privacy", () => {
  const privacy = is_privacy("Redacted for privacy");

  expect(privacy).toStrictEqual(true);
});

test("Redacted for privacy purposes", () => {
  const privacy = is_privacy("Redacted for privacy purposes");

  expect(privacy).toStrictEqual(true);
});

test("Privacy protected", () => {
  const privacy = is_privacy("Privacy protected");

  expect(privacy).toStrictEqual(false);
});

test("REDACTED", () => {
  const privacy = is_privacy("REDACTED");

  expect(privacy).toStrictEqual(false);
});
