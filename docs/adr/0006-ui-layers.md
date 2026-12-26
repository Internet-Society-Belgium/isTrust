# The UI package is split into layers that depend in one direction

Its folders are superseded by ADR-0007.

`packages/ui` held components that each did several jobs: an alert banner waited for its check, interpreted the finding, translated its text, and drew the banner. The extension popup and the website each built the whole brief again. The UI package is split into layers, and each layer only imports the layers below it. Each layer is a folder of `packages/ui/src`:

| Layer         | Rule                                                                           |
| ------------- | ------------------------------------------------------------------------------ |
| `kit/`        | Generic primitives such as `Tip` and `Popover`. Plain props, no async.         |
| `components/` | isTrust's own pieces, such as `Banner`, `Source` and `Issue`. Built on `kit`.  |
| `async/`      | The only loading and error states, and the `data-state` markers E2E tests use. |
| `evidence/`   | Renders evidence: each rule's message, colour and place. Synchronous.          |
| `brief/`      | One resource per check, the sections as data, and the `Brief` that draws them. |

`kit` ← `components` ← `evidence` ← `brief`, `components` ← `async`, and `brief` also uses `async`, `@istrust/lookup` and `@istrust/rules`. A `kit` primitive knows nothing of isTrust: no check, rule, brand or translation, so its labels come in props. What names isTrust's domain or brand, or translates its own text, is a component. The apps import `brief`, `kit` and `components` only: they supply the query, the cache, the language, and what they can do (visit history), and lay out the page around the brief.

Evaluation (ADR-0001) is not a layer of `ui` but its own package, `@istrust/rules`: plain TypeScript, no Solid, depending only on `@istrust/lookup`. Its rules are a registry, `rules`. Each rule reads one key, has a category (positive, negative, caution or neutral), and has one outcome: it fires on a finding or it doesn't. It gets every finding of that key too, for a rule that compares a finding with the others (a declared name that differs from a verified one). Two outcomes are two rules. A rule is pure and synchronous: the current date comes in its context, with the domain's registration date, which a CA's verification is compared with, or `pending` while whois may still give it (ADR-0002).

Where a rule shows is decided in `ui`, not in the rule. One table in `evidence`, with an entry per rule, gives its message and where it shows (its colour is its category's): in a banner, in the table's order, or on a row, explaining the value in a tip (hover, focus or tap) or replacing it. A banner rule always has a colour. For the other rules, an item of a section lists the rules tested on its findings, so the rules that read one finding (first visit, not enough history) show on different rows. The type of a row's rules is every rule that isn't a banner.

`evidence` gives each rule exactly one entry, typed by rule ID, so a new rule without its message and place doesn't compile.

`brief` has three folders, and its `index.tsx` is all the apps can use:

- `model/`: `createBrief(query, env)`. It runs the checks every app runs (`lookup.checks`) and those the sections bring, without naming any. A check is a descriptor: its ID, the domain name it runs on, the keys it writes, and how it runs.
- `sections/`: what the brief shows, as data. Each section (Owner, Domain, Visit) is a title and a list of items. Each item names the key it shows, not the checks that find it, and the rules that mark it. Its content only formats the value. A section that shows what not every app has also carries its own checks, or the reason the app lacks them. `sections/index.ts` builds and orders them from the env.
- `view/`: draws any section and any item.

When the app lacks what a section shows, the section says why. The app gives the reason in place of what is missing: `env.visits` is either the function that reads the visit history (ADR-0004), or an `unavailable_error(description, link?)`, so an app can't leave it out without a reason. The brief builds its sections from it: given the reader, the Visit section brings its own check, `lookup.history(reader)`; given the reason, it has no check and shows the reason. Only the section that shows what may be missing knows about it: `lookup` has no notion of what an app lacks, and no check sees the reason. The app translates the description, since its language is known from the start, and the link, when there is one, says where to get what is missing.

## Considered Options

- **Keep the brief in each app.** Rejected: two copies drift apart, and a new check has to be added twice.
- **Evaluation as a `ui` folder (`evaluate/`).** Rejected: rules have no JSX and need nothing from Solid, so a package tests them without the DOM, and with no Solid dependency, Solid code can't leak into them.
- **Placement by category** (decisions in banners, alerts on rows). Rejected: blacklisting and owner verification are decisions shown in banners, but a URL shortener is an alert that also shows in a banner. The view decides.
- **One prop or resource per check in the sections.** Rejected: the owner's names come from two checks, so a section would have to know which checks to merge.
- **Separate packages per layer.** Rejected: the apps are the only consumers, and lint rules enforce the direction inside one package at a lower cost.

## Consequences

- A new check changes `lookup`, one rule in the registry with its message, and one item in a section. The apps and `createBrief` don't change.
- Loading and error states, and the E2E contract (`data-state`), change in `async/` only. `Slot` shows one item's state with `Pending` (still on its way), `Quiet` (nothing to show, or failed) and `Fault` (failed while drawing, with a link to report it). `DomainSlot` shows the header's domain the same way: `idle` with no query, `loading` while it resolves, `error` (the user's mistake in red, any other failure covering the header), and `ready`, kept with `Pending` while a reload resolves it again. What keeps an item from its data, the reason the app lacks its section or the failure of its checks, is its cover: the section draws it over the row, and rows next to each other with the same cover share one, so the same link never shows twice in a row. The state comes from the checks that declare the item's key, with one rule: `ready` if any check found data, `loading` while the domain or the checks are still on their way and none found data, `error` when they are done, none found data and one failed (it might have found some), `empty` when they are done without data and none failed, `idle` when there is no domain to check (none asked for, or not a valid one, which the header reports), and `unavailable` when no check in this app declares the key, the case `UnavailableError` explains. While some, but not all, of the checks are pending, a ready item also shows `Pending`. A reload keeps what the checks found for the same domain on screen, as a ready item that also shows `Pending`, until they find it again. A check that fails on reload drops what it found before, and its item shows the failure like any other: the user asked for fresh data, and the old values, unmarked, would pass for it.
- ESLint `no-restricted-imports` rules per folder enforce the direction. An import that goes up the layers fails lint, and so does an app that imports anything but `brief`, `kit` and `components`. `kit` may not import anything outside `kit`, no `@istrust` package included. Of the layers, `components` may import only `kit`, and `async` only `kit` and `components`; both import only types from `@istrust/lookup` and `@istrust/rules` (`import type`, never a value): a component such as `Source` takes lookup's plain types, such as `Source` and `Link`, and the rule's category, not a finding.
