# @istrust/core

The trust checks. Glossary: `CONTEXT.md`. Commands and test kinds: `AGENTS.md`.

## When a live test fails

1. Rerun it alone: `npx vitest run --project live <path>` in `packages/core`. Timeouts, DNS errors, HTTP 429 or 5xx, and a failure that passes on rerun are the network or the service, not your change.
2. If it fails the same way twice, fetch the real response (`curl` the URL the check calls) and compare it with what the test expects. When the data changed upstream (for example, a registrar now redacts the registrant), update the expectation. When the format changed, fix the parser.
3. A live failure only points to your change if it involves the code you touched. Confirm that by running the same test on `v2`, in a separate worktree: `git fetch && git worktree add ../isTrust-v2 origin/v2`, then `npm ci` and the same `vitest` command there.
