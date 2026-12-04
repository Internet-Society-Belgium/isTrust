# Findings become evidence before the user sees them

isTrust plays the part of an intelligence staff, and the user is the commander: the staff collects and evaluates, the commander decides (the human firewall, ADR-0001). Military intelligence separates information, which says what a source reported, from intelligence, which has been evaluated and made relevant to a decision. isTrust makes the same split. A check returns **findings**: values with their sources. The UI evaluates each finding into **evidence**: the finding with its grade (verified or unverified), whether it is corroborated by independent sources, its category, and its indicators. A **brief** holds all the evidence about one subject and is what the extension and the website show. The terms are defined in `CONTEXT.md`.

## Considered Options

- **Keep categorizing findings directly in each component.** Rejected: the same rules (registration age, privacy registrant, verified or not) end up spread over alert, section, and source components and copied between the extension and the website, and they can only be tested through the UI.
- **Evaluate in core.** Rejected: ADR-0001 keeps categorization in the UI, so the extension and the website can change how evidence is shown without touching the checks.
- **Grade with the full Admiralty code** (source reliability A–F × information credibility 1–6). Rejected for now: isTrust only knows whether an authority vouched for a finding and how many sources agree. Two values plus "corroborated" say that without inventing precision.

## Consequences

- Evaluation is a set of pure functions from a finding to evidence, in the UI package, tested without rendering.
- Evaluation grades a finding and its sources, never the website. It never produces a Decision: only a third party does (ADR-0001).
- An indicator is always shown as an alert, and an alert always comes from an indicator.
- Every finding a brief shows is evidence. A finding that would not help the user decide is dropped by the check selection (ADR-0005), not hidden by evaluation.
- Owner sections that merge two checks (certificate and registration) wait for both, as before, so a corroborated finding never changes grade while the user reads it (ADR-0002).
