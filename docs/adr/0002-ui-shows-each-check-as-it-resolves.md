# The UI shows each check as soon as it resolves

The UI never waits for every check before showing anything. Each check (DNSSEC, certificate, registration, blacklist, platform) loads on its own, and its findings appear as soon as that check resolves. The user is the bottleneck of a human firewall (thesis §7.1.2.1), and attention is limited: under stress people take premature decisions (§6.1.1.1.3). Some sources are slow or rate-limited. Waiting for the slowest one would only delay the evidence the user is already looking at.

## Considered Options

- **Wait for every check, then show everything at once.** Rejected: the slowest source sets the delay for every finding. It also only makes sense with an overall verdict, which ADR-0001 rules out.
- **Stream each source within a check.** Rejected: core would need a streaming API, and merged findings (for example, certificate findings from crt.sh, SSLMate, and MerkleMap) would keep changing while the user reads them. A check still waits for all of its own sources and merges them once.

## Consequences

- Decisions and Alerts take the most prominent place (the alert banners at the top), so the most important information is seen first, as the thesis asks (§6.1.1.1.3). A check that resolves late fills its own place and doesn't push those aside.
- A check that fails or times out shows its own state (`error`, `unavailable`) and never blocks the others.
- An owner section that merges two checks (certificate and registration) waits for both, so a corroborated finding never changes grade while the user reads it.
- Each check is its own async resource with its own loading boundary (one `createResource` and `Suspense` per check today). A new check must follow the same pattern. The resources live in the brief model and the boundaries in the `async/` layer of `packages/ui` (ADR-0006).
