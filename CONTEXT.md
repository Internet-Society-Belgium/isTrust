# isTrust

isTrust helps a user decide for themselves whether a website is trustworthy, by showing what the website's owner and independent third parties say about its domain. The domain language follows the thesis _Empower users to identify phishing websites_ (Taes, 2025).

## Trust

**Trustworthiness**:
Whether the entity behind a website can be trusted, not only whether the connection to it is secure. A website can be fully secure and still be run by a malicious owner.
_Avoid_: Safety, security score

**Human firewall**:
The principle that the user, not isTrust, makes the decision on whether a website is trustworthy. isTrust gives them the situation awareness to make it.
_Avoid_: Automatic detection, classifier

## The ladder

Query → Check → **Finding** → evaluation → **Evidence** → **Brief** → the user decides (ADR-0001).

A finding says what a source found. Evidence says what the user can act on. A brief shows all the evidence about one domain.

## Collection

**Query**:
What asks for a brief, and the domain it names: a search, the active tab, or the context menu. Reloading a brief runs the checks again for the same query.
_Avoid_: Tasking, request, job

**Check**:
One kind of collection about a domain: DNSSEC, certificate, registration (whois/RDAP), blacklist, provider, or history.
_Avoid_: Test, scan, probe, whois (in the UI)

**History**:
The check on the user's own browser history: when they first visited the domain and how often. Its source is the user's browser, so only the extension can run it.
_Avoid_: Tracking, visits

**Source**:
The organization that provided a finding, with the links where it can be seen, and how far it verified a claim about the owner, if at all.
_Avoid_: Provider (a subject), origin

**Finding**:
A single value found by a check, together with the sources that back it. A finding is not judged yet.
_Avoid_: Result, data point

**Label**:
A classification a check attaches to a finding, for example a registrant that is a privacy or proxy service. A label has no source of its own.
_Avoid_: Tag, flag

**Subject**:
What a finding is about: the Owner, the Domain, the Server, or the Provider. The subject sets the domain name a check runs on: the effective one for Owner and Domain, the absolute one for Server and Provider. It classifies the finding, not where the brief shows it.
_Avoid_: Section

**Owner**:
The person or organization responsible for the effective domain name, as the registration and the certificate name them.
_Avoid_: Holder, registrant (outside whois)

**Domain** (subject):
The registered name and its life: its registration and the user's history with it.
_Avoid_: Website, site

**Server**:
The name the browser resolves and connects to, for example its DNSSEC protection or a blacklist entry.
_Avoid_: Host, hosting

**Provider**:
The service a domain name runs on when it is not the owner's own, for example a URL shortener or a disposable email service.
_Avoid_: Platform, host

## Evaluation

**Owner verification**:
How far a source checked a claim about the owner: identity (name and address) or legitimacy (legal existence, under strict rules). A source that only passed on what the owner declared has no owner verification.
_Avoid_: Validation (a format check), assurance level

**Rule**:
One known condition that evaluation tests a finding for, with the category of what it says: positive, negative, caution, or neutral.
_Avoid_: Check (a check collects, a rule evaluates), heuristic

**Statement**:
What a rule says about a finding when its condition holds, for example "registered less than 6 months ago".
_Avoid_: Message, result

**Indicator**:
A rule for a condition that attackers are known to exploit, for example a domain registered less than a year ago, a privacy or proxy registrant, a declared owner name that differs from a verified one, a disposable email provider, or a domain never visited before today. An indicator is always shown as an alert: it is a rule whose category is caution, or negative for a condition attackers rely on most (a domain registered less than 6 months ago).
_Avoid_: Red flag, threat, risk

**Evidence**:
A finding the user can act on: the finding, and the statements its rules make. Evaluation judges the finding, never the website.
_Avoid_: Intelligence (in the UI), result

## Presentation

**Brief**:
All the evidence about one domain, ordered for the user. The extension popup and the website each show one brief.
_Avoid_: Report, result, assessment

**App**:
Where a brief shows: the website or the browser extension. An app supplies what the brief needs, and says why when it can't (for example, the website has no visit history).
_Avoid_: Platform, client

**Category**:
Which way a rule's statement leans: positive, negative, caution, or neutral. It sets the statement's colour. Categories group into the levels of situation awareness a piece of evidence serves (thesis §6.1.1.2): Information, Hint, Decision, or Alert. A finding that no rule fires on is Information.
_Avoid_: Severity, status, tone

**Positive**:
The category of a source's verdict for the website (for example, a certificate authority verified the organization behind it). Only a source's verdict is positive: isTrust never reassures on its own. Shown in green.
_Avoid_: Good, safe

**Negative**:
The category of a source's verdict against the website (it is on a blacklist), or of an indicator attackers rely on most (registered less than 6 months ago). isTrust may raise this concern on its own. Shown in red.
_Avoid_: Bad, danger

**Caution**:
The category of any other indicator (for example, registered less than a year ago). Shown in amber.
_Avoid_: Warning

**Neutral**:
The category of a statement that explains what a finding means, without leaning either way. Shown without a colour.
_Avoid_: Info (that is Information: no rule fires)

**Information**:
A finding shown impartially, so the user builds their own understanding (for example, the registrant's organization and country).
_Avoid_: Fact, detail

**Hint**:
A statement that explains what a finding means (for example, "registrant information is not verified by default"): a rule whose category is neutral.
_Avoid_: Tip (that is the widget a statement may show in), explanation

**Decision**:
A statement of a trustworthiness verdict already reached by the user or a trusted third party, favourable or not (for example, the domain is on a blacklist, or a certificate authority verified the legitimacy of the organization behind it): a positive rule, or a negative one that reads a source's verdict.
_Avoid_: Score, rating, verdict

**Alert**:
How an indicator is shown: highlighted so the user notices it (for example, "registered less than a year ago"): a caution rule, or a negative one that reads anything but a source's verdict.
_Avoid_: Warning, error

**Tip**:
The small box that shows a short text about what it wraps, the same with a mouse, a keyboard or a finger: the name of an icon or a button, or what a word or a value means. It stays until the pointer or the focus leaves, Escape, a press elsewhere, or another tip opening; a click never closes it. One a click or a tap opened stays when the pointer leaves. One that tells what a word or a value means (a rule's text, DNSSEC) is a term: the word is a Tab stop described by its tip, and its tip may hold a link. A widget, not a kind of statement: a statement of any category may show in a tip.
_Avoid_: Tooltip, hint, `title`

**Overlay**:
A box drawn over the page, in the browser's top layer (over the page where it has none, ADR-0008), that Escape or a press elsewhere closes: a popover, or a tip. Overlays nest: a tip in a popover is its child, and a press on it is no press elsewhere for the popover. Escape closes the innermost overlay in view inside or around the focus, else the page's, with what it holds and every other open tip; other popovers stay open. One tip shows at a time, beside its parents. Not one of the UI package's folders (ADR-0007).
_Avoid_: Layer, modal

## Domain

**Absolute domain name**:
The fully qualified domain name, exactly as visited, subdomains included. It identifies the server and the connection to it.
_Avoid_: Full domain, hostname, URL

**Effective domain name**:
The registrable part of the absolute domain name, per the Public Suffix List. It identifies the entity that controls the website.
_Avoid_: Root domain, base domain, apex
