# E2E tests (Chrome)

Playwright tests of the built website and the built Chrome extension. Commands: `AGENTS.md`, section "E2E tests".

## How the offline run works (`fixtures/`)

- Every request goes through `network.ts`. DoH queries get an answer built from the scenario (`doh.ts`). Other requests replay `scenarios/istrust.org.json`. Anything else is aborted, and the test fails with the list of unexpected requests. A new endpoint in a check therefore fails the E2E tests until the scenario is recorded again.
- The browser clock is frozen to the recording date, and `Math.random` is seeded (`random.ts`), so the checks shuffle their sources the same way in every run.
- `npm run record:e2e` rebuilds the website and the extension, then rewrites the scenario from the real services. Run it through this command, not `-w e2e-chrome`: the builds it needs come from Turbo. `tests/record.spec.ts` is the one spec outside `*.live.spec.ts` that reaches the network: it runs only in the `record` project. Review the diff, and update the test expectations if the data changed. Don't edit the scenario by hand: for a state `istrust.org` doesn't have (DNSSEC, a blocked domain), add a variant in `fixtures/variants.ts` and select it with `test.use({ variant: "…" })`.
- Tests find elements by `data-testid` (`header-domain`, `alert-banner`, and the result items such as `dnssec` and `registration`) and `data-state` (`loading`, `unavailable`, `empty`, `error`, `ready`, `not-available`), set in `packages/ui`. They compare text through `@istrust/i18n`, so the same assertion works in every language.
