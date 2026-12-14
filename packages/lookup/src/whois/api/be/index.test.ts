import { afterEach, expect, test, vi } from "vitest";
import { get_data } from ".";

const DNS_BELGIUM = {
  organization: "DNS Belgium",
  country: "BE",
  links: ["https://www.dnsbelgium.be/"],
};

function stub_api(verificationStatus: string | null) {
  vi.stubGlobal("fetch", (url: string) =>
    Promise.resolve(
      Response.json(
        url.includes("/registration/")
          ? { domainInfo: { created: "2012-06-13" }, registrant: "c1" }
          : { companyName: "Example vzw", country: "BE", verificationStatus },
      ),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("an approved registrant is verified by the registry", async () => {
  stub_api("APPROVED");

  const data = await get_data("example.be", true);

  const verified = {
    ...DNS_BELGIUM,
    verification: "identity",
    verifier: "registry",
  };
  expect(data.organizations).toStrictEqual([
    { value: "Example vzw", sources: [verified] },
  ]);
  expect(data.countries).toStrictEqual([{ value: "BE", sources: [verified] }]);
  expect(data.registrations[0].sources).toStrictEqual([DNS_BELGIUM]);
});

test("any other registrant is only declared", async () => {
  stub_api(null);

  const data = await get_data("example.be", true);

  expect(data.organizations).toStrictEqual([
    { value: "Example vzw", sources: [DNS_BELGIUM] },
  ]);
  expect(data.countries).toStrictEqual([
    { value: "BE", sources: [DNS_BELGIUM] },
  ]);
});
