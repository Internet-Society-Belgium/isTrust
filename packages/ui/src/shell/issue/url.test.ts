import { describe, expect, test } from "vitest";
import { issueBug, issueFeature, issueURL } from "./url";

describe("issueURL", () => {
  test("opens a new issue with the labels and the body", () => {
    const body = "# Error message\nfetch failed: 50% (a&b=c)";
    const url = new URL(issueURL("bug", body));

    expect(url.origin + url.pathname).toBe(
      "https://github.com/Internet-Society-Belgium/isTrust/issues/new",
    );
    expect(url.searchParams.get("labels")).toBe("bug");
    expect(url.searchParams.get("body")).toBe(body);
  });
});

describe("issue bodies", () => {
  test("the feature request contains the message", () => {
    expect(issueFeature("TLD not supported")).toContain(
      "# Is your feature request related to a problem?\nTLD not supported\n",
    );
  });

  test("the bug report contains the message", () => {
    expect(issueBug("Unexpected token", { name: "website" })).toContain(
      "# Error message\nUnexpected token\n",
    );
  });

  test("the bug report names the check that failed, when known", () => {
    const website = { name: "website" } as const;
    expect(issueBug("fetch failed", website, "whois")).toContain(
      "# Error message\nfetch failed\n\n# Check\nwhois\n",
    );
    expect(issueBug("fetch failed", website)).not.toContain("# Check");
  });

  test("the website ticks istrust.org only", () => {
    const body = issueBug("e", { name: "website" });
    expect(body).toContain("- [x] istrust.org");
    expect(body.match(/\[x\]/g)).toHaveLength(1);
  });

  test.each([
    ["chrome", "chrome"],
    ["firefox", "firefox"],
    ["edge", "edge"],
    ["safari-macos", "safari"],
    ["safari-ios", "safari"],
  ])("the %s build ticks the extension and %s", (build, box) => {
    const body = issueBug("e", { name: "extension", build });
    expect(body).toContain("- [x] webextension");
    expect(body).toContain(`    - [x] ${box}`);
    expect(body.match(/\[x\]/g)).toHaveLength(2);
  });
});
