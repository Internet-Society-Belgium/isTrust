// The extension against the real services (`npm run test:e2e:live`). Upstream
// data changes, so this only checks that every check settles and that the
// registration date is found. See AGENTS.md before acting on a failure.
import {
  domain,
  expect,
  live_timeout,
  extension_test as test,
} from "../fixtures/test";

test("checks a domain", async ({ open_popup }) => {
  test.setTimeout(live_timeout + 60_000);
  const popup = await open_popup(domain);
  await expect
    .poll(() => popup.text('[data-testid="header-domain"]'))
    .toContain(domain);
  await popup.wait_for_results(live_timeout);
  expect(await popup.ready("registration")).not.toBe("");
});
