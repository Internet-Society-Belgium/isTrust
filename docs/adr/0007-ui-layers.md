# The UI package is split into layers that depend in one direction

`packages/ui` held components that each did several jobs: an alert banner waited for its check, interpreted the finding, translated its text, and drew the banner. The extension popup and the website each built the whole brief again, with the same chain of resources and the same section tree. The UI package is now split into layers, and each layer only imports the layers below it:

| Layer       | Holds                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| `kit/`      | Presentational primitives: icons, banner, row, section, popover, list, search bar. No core types, no async.              |
| `evaluate/` | Pure functions from a finding to evidence (ADR-0006): grade, corroboration, category, indicators, issue kind.            |
| `async/`    | The loading and error boundaries, and the `data-state` markers the E2E tests rely on. The only layer that uses them.     |
| `evidence/` | Synchronous renderers of evidence: values, sources, banners, issues.                                                     |
| `brief/`    | The model (one resource per check for a subject), one view per check that connects the model to a renderer, and `Brief`. |

`kit` ← `evaluate` ← `evidence` ← `brief`, and `brief` also uses `async` and core. The apps import `brief` and `kit` only: they supply the tasking, the cache, the language, and what the platform can do (visit history), and lay out the page around the brief.

## Considered Options

- **Keep the brief in each app.** Rejected: two copies of about 500 lines drift apart, and a new check has to be added twice.
- **Separate packages per layer.** Rejected for now: the apps are the only consumers, and lint rules enforce the direction inside one package at a lower cost.

## Consequences

- A new check changes core, the model, one evaluation rule, one renderer, and one view. The apps don't change.
- Loading and error states change in one place (`async/`), and so does the E2E contract (`data-testid`, `data-state`).
- ESLint `no-restricted-imports` rules per folder enforce the direction. An import that goes up the layers fails lint.
- Moving to another reactivity model (such as Solid 2 async) touches `brief/` and `async/` only.
