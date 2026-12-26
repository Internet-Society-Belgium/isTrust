# Testing

Unit tests live in `packages/lookup`, `packages/rules` and `packages/ui` (vitest), E2E tests in `tests/e2e-chrome` (Playwright, see [E2E tests](#e2e-tests)).

`packages/rules` tests, and the `packages/ui` tests but its `*.browser.test.ts`, run in Node, without a DOM. The rules tests run every rule on its cases in `rules.test.ts` (one finding it fires on, one it stays quiet on): type checking fails until a new rule has them. The `ui` tests check pure logic in `.ts` files (such as `evidence/rules.ts`), not the components: keep new logic in such a file. What needs a real page (the top layer, focus, the Tab order, presses) goes in a `*.browser.test.ts` file instead: the `browser` project in `packages/ui/vitest.config.js` runs those in headless Chromium (Vitest browser mode), offline, through the module's interface (for example `kit/overlay.browser.test.ts` drives `createOverlay`). They need the Chromium the E2E tests install. Evaluation belongs in `packages/rules` (ADR-0006). A rule reads the current date from its `Context`, never from `new Date()`.

The `packages/lookup` unit tests come in two kinds:

- **`*.test.ts`: offline tests.** They don't touch the network, give the same result every time, and are what `npm test`, `npm run verify`, and CI run.
- **`*.live.test.ts`: live tests.** They call the real services the checks use (DNS-over-HTTPS, RDAP, the `.be` whois API, Certspotter, Quad9, the public lists). Run them with `npm run test:live`. They need network access, and can fail because of a transient network error or because upstream data changed. Rerun before suspecting your change, and compare against the real response before changing a parser or an expectation.

Name a new test `*.live.test.ts` if it reaches the network, and `*.test.ts` otherwise. The two kinds are separate vitest projects (`unit` and `live`, see `packages/lookup/vitest.config.js`). In the `unit` project, `vitest.offline.ts` blocks `fetch`, `WebSocket`, TCP and UDP sockets, and every `node:dns` query, and fails the test even if the code catches the error. Stub the call, or move the test to a `*.live.test.ts` file. The guard records calls per test, so a call made with `test.concurrent` can be blamed on the wrong test, and a call made after the file's last hook (for example from a retry timer) is not reported.

## Which commands need the network

| Command                                               | Network | Deterministic |
| ----------------------------------------------------- | ------- | ------------- |
| `npm run verify`, `npm run verify:force`              | No      | Yes           |
| `npm run test`, `lint`, `check-types`, `format:check` | No      | Yes           |
| `npm run verify:e2e`, `npm run test:e2e`              | No      | Yes           |
| `npm run test:live`, `npm run test:e2e:live`          | Yes     | No            |
| `npm run record:e2e`                                  | Yes     | No            |

Apart from these, only `npm ci` and `npx -w e2e-chrome playwright install chromium` need the network, to install dependencies and the browser. `npm run test` needs that browser too, for the `ui` browser tests.

## When a live test fails

1. Rerun it alone: `npx vitest run --project live <path>` in `packages/lookup`. Timeouts, DNS errors, HTTP 429 or 5xx, and a failure that passes on rerun are the network or the service, not your change.
2. If it fails the same way twice, fetch the real response (`curl` the URL the check calls) and compare it with what the test expects. When the data changed upstream (for example, a registrar now redacts the registrant), update the expectation. When the format changed, fix the parser.
3. A live failure only points to your change if it involves the code you touched. Confirm that by running the same test on `v2`, in a separate worktree: `git fetch && git worktree add ../isTrust-v2 origin/v2`, then `npm ci` and the same `vitest` command there.

## E2E tests

`tests/e2e-chrome` runs the built website and the built Chrome extension (MV3, which also covers Edge) in Chromium. Turbo builds both first. Firefox and Safari aren't covered.

- Once per machine: `npx -w e2e-chrome playwright install chromium`.
- `npm run test:e2e`: offline. `tests/*.spec.ts` check `istrust.org` in the website (`en`, `fr`, `nl`) and in the extension popup, for the active tab and for a domain from the context menu.
- `npm run test:e2e:live`: `tests/*.live.spec.ts`, against the real services, with loose assertions. CI runs it on pull requests, before merge (job `e2e_live` in `ci.yml`), not on pushes to `v2`. The offline E2E job (`e2e`) runs on pushes to `v2` and on non-draft pull requests. Treat a failure like a [failing live test](#when-a-live-test-fails).
- After a failure: `npx -w e2e-chrome playwright show-report`, or open the trace it lists (`npx -w e2e-chrome playwright show-trace <trace.zip>`).

## How the offline run works (`tests/e2e-chrome/fixtures/`)

- Every request goes through `network.ts`. DoH queries get an answer built from the scenario (`doh.ts`). Other requests replay `scenarios/istrust.org.json`. Anything else is aborted, and the test fails with the list of unexpected requests. A new endpoint in a check therefore fails the E2E tests until the scenario is recorded again.
- The browser clock is frozen to the recording date, and `Math.random` is seeded (`random.ts`), so the checks shuffle their sources the same way in every run. A test that waits on a timer (a tip's hover delay) calls `fake_clock()` before `page.goto`, then moves time with `page.clock.runFor`.
- `npm run record:e2e` rebuilds the website and the extension, then rewrites the scenario from the real services. Run it through this command, not `-w e2e-chrome`: the builds it needs come from Turbo. `tests/record.spec.ts` is the one spec outside `*.live.spec.ts` that reaches the network: it runs only in the `record` project. Review the diff, and update the test expectations if the data changed. Don't edit the scenario by hand: for a state `istrust.org` doesn't have (DNSSEC, a blocked domain), add a variant in `fixtures/variants.ts` and select it with `test.use({ variant: "…" })`.
- Tests find elements by `data-testid` (`header-domain`, `banner`, and the result items such as `dnssec` and `registration`) and `data-state` (`idle`, `loading`, `empty`, `error`, `ready`, `unavailable`), set in `packages/ui`, and a banner by its category in `data-type` (`positive`, `caution`, `negative`). The tips and lines have `tip`, `tip-trigger`, `overflow`, `slider` and `thumb`. Where the role is what is tested (a button, a dialog, a link to screen readers), they find an element by its ARIA role and an `i18n` name. They compare text through `@istrust/i18n`, so the same assertion works in every language.
