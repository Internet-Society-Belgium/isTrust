# isTrust

isTrust verifies the trustworthiness of any website. It ships as a browser extension (Chrome, Edge, Firefox, Safari) and a website ([istrust.org](https://www.istrust.org/)). The checks behind it (DNSSEC, certificates, whois/RDAP, blacklists, provider detection) live in a shared package.

## Workspace

npm workspaces orchestrated by Turborepo. Node `>=24` (see `.nvmrc`), npm 11.

| Path                | Package             | What it is                                            |
| ------------------- | ------------------- | ----------------------------------------------------- |
| `apps/webextension` | `webextension`      | Browser extension (WXT, Solid)                        |
| `apps/website`      | `website`           | Website (Astro, Solid)                                |
| `packages/lookup`   | `@istrust/lookup`   | The checks. Unit and live tests (vitest)              |
| `packages/rules`    | `@istrust/rules`    | The rules that evaluate findings. Unit tests (vitest) |
| `packages/ui`       | `@istrust/ui`       | Shared Solid components and Tailwind styles           |
| `packages/i18n`     | `@istrust/i18n`     | Translations (`en` source strings, `fr`, `nl`)        |
| `tests/e2e-chrome`  | `e2e-chrome`        | Playwright E2E tests of the website and the extension |
| `configs/*`         | `@istrust/*-config` | Shared ESLint, Prettier, Tailwind, TypeScript configs |

## Rules

- Before finishing a change, run `npm run verify` from the repo root. It must pass. When the change touches the apps, `packages/ui`, or what the checks show, run `npm run verify:e2e`.
- Run checks through Turbo (`npm run …`, `npx turbo …`): apps use the packages' built `dist/`.
- A test that reaches the network is named `*.live.test.ts`. Every other test must run offline.
- Add a user-facing string with `i18n("<English text>", …)` (in lookup, a user error's `user_error("<English text>")`) and add the key to `fr.ts` and `nl.ts`.
- Never edit generated files or build output by hand.
- Branch from `v2` and open pull requests against `v2`. Commits follow Conventional Commits. Don't bump versions.
- Keep comments to a minimum. Code explains itself through names and structure; a comment only gives a why the code can't show, in one line.
- Use the glossary's terms (`CONTEXT.md`) and respect the ADRs (`docs/adr/`).

## Docs

| Doc                                          | Read it for                                                              |
| -------------------------------------------- | ------------------------------------------------------------------------ |
| [`docs/development.md`](docs/development.md) | Commands, `verify` output, Turbo caveats, generated files, conventions   |
| [`docs/testing.md`](docs/testing.md)         | Unit, live, and E2E tests; network use; failing live tests; E2E fixtures |
| [`CONTEXT.md`](CONTEXT.md)                   | The domain glossary                                                      |
| [`docs/adr/`](docs/adr/)                     | Design decisions                                                         |
