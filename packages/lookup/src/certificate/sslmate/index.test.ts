import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { get_data } from ".";

// Offline: `fetch` answers one search, and each certificate's DER is its name,
// or "unreadable" for one that fails to parse.
vi.mock("@/certificate/x509", () => ({
  parse_cert: (der: string) => {
    if (der === "unreadable") throw new Error("Unreadable certificate");
    return der;
  },
  is_valid_cert: () => Promise.resolve(true),
  get_data: (der: string) => ({ organization: der }),
}));

const issuance = (cert_der: string) => ({
  dns_names: ["example.test"],
  not_before: "2000-01-01T00:00:00Z",
  not_after: "2999-01-01T00:00:00Z",
  revoked: false,
  cert_der,
});

function search(...ders: string[]) {
  vi.stubGlobal("fetch", () =>
    Promise.resolve(Response.json(ders.map(issuance))),
  );
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("skips a certificate that can't be read and keeps the others", async () => {
  search("unreadable", "Shop BV");
  expect(await get_data("example.test")).toStrictEqual([
    { organization: "Shop BV" },
  ]);
});

test("fails when no certificate could be read", async () => {
  search("unreadable", "unreadable");
  await expect(get_data("example.test")).rejects.toMatchObject({
    name: "SourceError",
  });
});

test("answers no certificate when the search finds none", async () => {
  search();
  expect(await get_data("example.test")).toStrictEqual([]);
});
