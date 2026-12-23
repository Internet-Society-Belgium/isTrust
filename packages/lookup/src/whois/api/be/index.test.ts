import { afterEach, expect, test, vi } from "vitest";
import { get_data } from ".";

const DNS_BELGIUM = {
  organization: "DNS Belgium",
  country: "BE",
  links: [{ href: "https://www.dnsbelgium.be/", kind: "website" }],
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

// DNS Belgium's approval is a fraud check on the registrant, not a
// verification of the owner shown.
test.each(["APPROVED", "NOT_VERIFIED", null])(
  "a registrant %s is only declared",
  async (verificationStatus) => {
    stub_api(verificationStatus);

    const data = await get_data("example.be", true);

    expect(data.organizations).toStrictEqual([
      { value: "Example vzw", sources: [DNS_BELGIUM] },
    ]);
    expect(data.countries).toStrictEqual([
      { value: "BE", sources: [DNS_BELGIUM] },
    ]);
    expect(data.registrations[0].sources).toStrictEqual([DNS_BELGIUM]);
  },
);
