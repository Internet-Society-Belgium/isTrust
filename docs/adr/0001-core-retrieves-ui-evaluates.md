# Core retrieves findings, the UI evaluates them into evidence, the user decides

isTrust is a _human firewall_: the user, not the tool, decides whether a website is trustworthy, because risk, degree of trust, and culture depend on the person, and a fully automated verdict only reflects the tool's point of view (thesis §5.1.3.3, §6.1.1). isTrust works like an intelligence staff that informs a commander: it collects and evaluates, the user decides. `@istrust/lookup` retrieves **findings** about a domain and returns them as `Finding<T>`, always with their sources, and for claims about the owner, how far each source verified them. The UI evaluates each finding into **evidence**, through the rules of `@istrust/rules` (ADR-0006),: its category (Information, Hint, Decision, or Alert, thesis §6.1.1.2), and its indicators. A **brief** shows the evidence, labelled by meaning rather than by technology. The checks stay reusable and testable without presentation, and the extension and the website can change how evidence is shown without touching them.

## Considered Options

- **Compute a trust score in core.** Rejected: the thesis leaves aggregation "in the user's head" (§6.1.2.3), and a score hides which source said what.
- **Detect phishing with similarity or machine learning.** Rejected: it decides for the user, evasion techniques can defeat it, and it only reflects the model's view of risk (§3.5.1, §5.1.3.1).
- **Grade with the full Admiralty code** (source reliability × information credibility). Rejected: isTrust only knows whether an authority vouched for a finding, and how strictly (identity or legitimacy). It shows that per source instead of inventing a score.

## Consequences

- Core never returns a finding without its sources. If the UI needs a value that no source backs, the check is missing, not the UI.
- Core may classify what the data says (a certificate authority verified the owner's legitimacy, an owner name is a privacy or proxy service, a domain is a URL shortener). A check classifies by attaching labels to the findings it writes, and Owner names get the same labels whichever check found them. Classification is not evaluation: the category and indicators are decided by the rules only, never by a check. Thresholds such as "registered less than a year ago" are an example.
- Evaluation is a set of pure functions from a finding to evidence, tested without rendering. It judges a finding, never the website.
- Only a source can produce a Decision: a blacklist entry, or a certificate authority's verification of the owner's identity or legitimacy. isTrust itself never issues one.
- An indicator is always shown as an alert, and an alert always comes from an indicator.
- A finding's subject sets the domain name its check runs on. Owner and Domain findings (registration, certificate, history) use the effective domain name. Server and Provider findings (DNSSEC, blacklist, provider) use the absolute domain name (§6.1.2.1). Where the brief shows a finding is a separate choice.
