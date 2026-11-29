# Common retrieves findings, the UI categorizes them, the user decides

isTrust is a _human firewall_: the user, not the tool, decides whether a website is trustworthy, because risk, degree of trust, and culture depend on the person, and a fully automated verdict only reflects the tool's point of view (thesis §5.1.3.3, §6.1.1). The code follows that split. `@istrust/common` retrieves findings about a domain and returns them as `Finding<T>`, always with their sources and whether they are verified. The UI (`packages/ui` and the apps) puts each finding into a category (Information, Hint, Decision, or Alert, thesis §6.1.1.2), labels it by meaning rather than by technology, and shows only what the user needs. The checks stay reusable and testable without presentation. The extension and the website can also change how findings are categorized and worded without touching the checks.

## Considered Options

- **Compute a trust score in common.** Rejected: the thesis leaves aggregation "in the user's head" (§6.1.2.3), and a score hides which source said what.
- **Detect phishing with similarity or machine learning.** Rejected: it decides for the user, evasion techniques can defeat it, and it only reflects the model's view of risk (§3.5.1, §5.1.3.1).

## Consequences

- Common never returns a finding without its sources. If the UI needs a value that no source backs, the check is missing, not the UI.
- Common may classify what the data says (a certificate is `EV`, a registrant is a privacy or proxy service, a domain is a URL shortener). Classification is not categorization: whether that fact is an Information, a Hint, a Decision, or an Alert is decided in the UI only. Thresholds such as "registered less than a year ago" are an example.
- Only a third party can produce a Decision (a blacklist entry, an EV validation). isTrust itself never issues one.
- Owner checks (registration, certificate) run on the effective domain name. Server checks (DNSSEC, blacklist, platform) run on the absolute domain name (§6.1.2.1).
