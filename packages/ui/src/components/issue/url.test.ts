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

  test("the bug report contains the message, with no scope checked outside a browser", () => {
    const body = issueBug("Unexpected token");

    expect(body).toContain("# Error message\nUnexpected token\n");
    expect(body).not.toContain("[x]");
  });

  test("the bug report names the check that failed, when known", () => {
    expect(issueBug("fetch failed", "whois")).toContain(
      "# Error message\nfetch failed\n\n# Check\nwhois\n",
    );
    expect(issueBug("fetch failed")).not.toContain("# Check");
  });
});
