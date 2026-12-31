# The UI package is three silos: kit, shell and brief

ADR-0006 split `packages/ui` into four layers. Two of them, `async/` and `evidence/`, served only the brief, and `kit/` mixed generic primitives with isTrust's pieces: those the apps lay out (`Header`, `Footer`, `SearchBar`, `Issue`) and those only the brief draws (`Banner`, `Source`, `Term`, the date text). The top level showed four layers where the apps see two things: the brief, and the page around it. `packages/ui/src` now has three folders, and each only imports the folders below it:

| Folder   | Rule                                                                                                                             |
| -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `kit/`   | Generic primitives such as `Tip` and `Popover`. Plain props, no async, nothing of isTrust: no check, rule, brand or translation. |
| `shell/` | The page around the brief, which the apps lay out: `header`, `footer`, `search`, `issue`, `logo`, `App`.                         |
| `brief/` | The brief and everything only it uses. Its `index.tsx` is all the apps can use of it.                                            |

`kit` ← `shell` ← `brief`. Inside `brief`, from the bottom:

- `env.ts`: `BriefEnv`, which the folders above `parts` read.
- `parts/`: what only the brief draws, out of `kit`: `banner`, `source`, `term`, `date`.
- `state/`: what was `async/`: the only loading and error states, and the `data-state` markers E2E tests use.
- `evidence/`: unchanged from ADR-0006, but may not import `state`.
- `sections/`, then `model/`, then `view/`: unchanged from ADR-0006. `sections` may not import `model`, so `createBrief` reads the sections and not the other way round.

Everything else in ADR-0006 holds: the evidence table, the sections as data, the covers and the item states.

## Considered Options

- **Keep the four layers, with isTrust's pieces in a `components/` layer.** Rejected: a layer that one feature uses is part of that feature, and a reader can't tell what the apps may use.
- **Keep `async/` at the top level for a future feature.** Rejected until a second feature needs it; then it moves up.

## Consequences

- `brief/index.tsx` also exports `unavailable_error` from `shell/issue`, which matches it in the Issue view, and `browser_name` from `shell/app`, next to the `App` it names.
- The apps import `@istrust/ui/brief`, `@istrust/ui/shell/*` and `@istrust/ui/kit/*`: the package's `exports` lists only these, so any other path doesn't resolve.
- ESLint `no-restricted-imports` rules per folder enforce the direction, inside `brief` too. `kit` imports nothing outside `kit`, no `@istrust` package included. `shell`, `brief/env.ts`, `brief/parts` and `brief/state` import only types from `@istrust/lookup` and `@istrust/rules`.
