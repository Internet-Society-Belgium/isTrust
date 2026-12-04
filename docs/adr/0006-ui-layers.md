# The UI package is split into layers that depend in one direction

`packages/ui` held components that each did several jobs: an alert banner waited for its check, interpreted the finding, translated its text, and drew the banner. The extension popup and the website each built the whole brief again. The UI package is split into layers, and each layer only imports the layers below it:

| Layer       | Rule                                                                               |
| ----------- | ---------------------------------------------------------------------------------- |
| `kit/`      | Presentational primitives. No core types, no async.                                |
| `evaluate/` | Pure functions from a finding to evidence (ADR-0001). No JSX.                      |
| `async/`    | The only loading and error boundaries, and the `data-state` markers E2E tests use. |
| `evidence/` | Renders evidence. Synchronous.                                                     |
| `brief/`    | One resource per check, one view per check, and the `Brief` that orders them.      |

`kit` ← `evaluate` ← `evidence` ← `brief`, and `brief` also uses `async` and core. The apps import `brief` and `kit` only: they supply the tasking, the cache, the language, and what the platform can do (visit history), and lay out the page around the brief.

## Considered Options

- **Keep the brief in each app.** Rejected: two copies drift apart, and a new check has to be added twice.
- **Separate packages per layer.** Rejected: the apps are the only consumers, and lint rules enforce the direction inside one package at a lower cost.

## Consequences

- A new check changes core, the model, one evaluation rule, one renderer, and one view. The apps don't change.
- Loading and error states, and the E2E contract (`data-testid`, `data-state`), change in `async/` only.
- ESLint `no-restricted-imports` rules per folder enforce the direction. An import that goes up the layers fails lint.
