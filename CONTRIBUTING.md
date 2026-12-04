# Contributing

Report a bug or request a feature with an [issue](https://github.com/Internet-Society-Belgium/isTrust/issues/new/choose).

## Propose changes

You need [git](https://git-scm.com/) and [Node.js](https://nodejs.org/en/) (version in `.nvmrc`). In VS Code, the ESLint, Prettier, and Tailwind CSS IntelliSense extensions help.

1. [Fork the repository](https://github.com/Internet-Society-Belgium/isTrust/fork) and clone your fork:

   ```bash
   git clone https://github.com/<YOUR_USERNAME>/isTrust.git
   cd isTrust
   npm ci
   ```

2. Create a branch from `v2`: `git checkout -b <FEATURE> origin/v2`.
3. For each commit, run `npm run verify` (it must pass), then `npm run commit` for a [Conventional Commits](https://www.conventionalcommits.org/) message.
4. Push and open a pull request against `v2`. Keep committing to it until it's approved.

The other commands, the tests, and the project layout are in [AGENTS.md](AGENTS.md). The domain terms are in [CONTEXT.md](CONTEXT.md), and the design decisions in [docs/adr/](docs/adr/).
