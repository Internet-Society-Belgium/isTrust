import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { DOH_RESOLVERS } from "./dnssec/resolvers";

// PRIVACY.md must name every service the checks contact. A new source fails
// this test until the policy (and the DPO) know about it.
const policy = readFileSync(join(__dirname, "../../../PRIVACY.md"), "utf8");

function source_files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return source_files(path);
    return entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")
      ? [path]
      : [];
  });
}

// Hosts of literal URLs passed to fetch(). RDAP servers come from the IANA
// bootstrap at run time, so the policy names the bootstrap instead.
const hosts = new Set(
  source_files(__dirname).flatMap((file) =>
    [
      ...readFileSync(file, "utf8").matchAll(
        /fetch\(\s*[`"'](https:\/\/[^/`"'$?]+)/g,
      ),
    ].map((match) => new URL(match[1]).host),
  ),
);

describe("PRIVACY.md", () => {
  test("finds the fetched hosts", () => {
    expect(hosts.size).toBeGreaterThan(5);
  });

  test.each([...hosts])("names %s", (host) => {
    expect(policy).toContain(`https://${host}`);
  });

  test.each(DOH_RESOLVERS.map(({ name }) => name))(
    "names the DNS resolver %s",
    (name) => {
      expect(policy).toContain(name);
    },
  );
});
