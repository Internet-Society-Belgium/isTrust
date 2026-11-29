# Show only the findings the user needs

More data does not make a better decision. Working memory holds about 7 ± 2 items, and too many findings stop the user from understanding them and anticipating what comes next (thesis §6.1.1.1.2). isTrust therefore shows a small set of findings, each chosen because it serves one of the trust principles (identity, time, information, first-party information, second-party opinions, third-party ratings, formal and social controls, security; §6.1.2). Findings are grouped in one view and labelled by what they mean, not by the technology behind them. This trades completeness for decisions the user can actually make. Experts can still get the raw data from the source links.

## Considered Options

- **Show everything the sources return** (full whois records, every certificate field). Rejected: it overloads working memory and reads as technical noise to everyday users.

## Consequences

- A new check or finding must say which trust principle it serves and what category it takes (ADR-0001). "The source returns it" is not a reason.
- When a new finding is added, look for one to drop or merge. The selection is not proven to be the best, and the thesis leaves improving it, for example through a user survey, to future work (§7.1.4.1).
- Labels name the meaning ("Registration", "Known to be malicious"), not the protocol ("RDAP", "Quad9"). The protocol shows up only in the sources.
