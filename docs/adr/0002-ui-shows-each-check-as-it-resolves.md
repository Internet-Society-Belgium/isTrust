# The UI shows each check as soon as it resolves

The UI never waits for every check before showing anything. Each check (DNSSEC, certificate, registration, blacklist, provider) loads on its own, and its findings appear as soon as that check resolves. The user is the bottleneck of a human firewall (thesis §7.1.2.1), and attention is limited: under stress people take premature decisions (§6.1.1.1.3). Some sources are slow or rate-limited. Waiting for the slowest one would only delay the evidence the user is already looking at.

## Considered Options

- **Wait for every check, then show everything at once.** Rejected: the slowest source sets the delay for every finding. It also only makes sense with an overall verdict, which ADR-0001 rules out.
- **Wait for both owner checks.** Rejected: crt.sh has no time limit, and an empty section doesn't stop a user under stress from deciding without the owner (premature closure, §6.1.1.1.3). The registration's values show without a verification mark, and the pending marker says the certificate may add verified ones.
- **Stream each source within a check.** Rejected: lookup would need a streaming API, and merged findings (for example, certificate findings from crt.sh, SSLMate, and MerkleMap) would keep changing while the user reads them. A check still waits for all of its own sources and merges them once.

## Consequences

- Decisions and Alerts take the most prominent place (the alert banners at the top), so the most important information is seen first, as the thesis asks (§6.1.1.1.3). A check that resolves late fills its own place and doesn't push those aside.
- A check that fails or times out shows its own state (`error`) and never blocks the others.
- The owner section merges two checks (registration and certificate) and waits for neither. It shows the values of the first one to resolve, with a pending marker next to them until the other resolves. Then the other's values join. While the checks for a domain load, a value shown never disappears: it can only gain sources, or be followed by other values. A failed reload is the exception (ADR-0006). "No information available" shows only once both are done and found nothing; if one failed, the item shows the failure instead.
- The certificate check has a deadline (30 s): past it, its requests stop and it counts as failed, so no value stays "being checked" forever. It also fails when none of its sources could be read: "no certificate" is only said when a source answered so, never for a source that failed.
- A finding that did not change when another check resolves is not drawn again, so a popover the user opened stays open.
- Each check is its own async resource, and a new check must follow the same pattern. The resources live in the brief model, which reads them without suspending: one Suspense boundary around an item would hide the values that have arrived. The `async/` layer of `packages/ui` turns the state of an item's checks into what it shows (ADR-0006).
