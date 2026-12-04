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

isTrust works like an intelligence staff that informs a commander: it collects, evaluates, and briefs, and the user decides. Each step refines the previous one (ADR-0006):

Tasking → Check → Record → **Finding** → evaluation → **Evidence** → **Brief** → the user decides.

A finding says what a source found. Evidence says what the user can do with it. A brief puts all the evidence about one subject in front of the user.

## Collection

**Subject**:
The domain a brief is about, known by its absolute and effective domain names.
_Avoid_: Target, site

**Tasking**:
What asks for a brief: a search, the active tab, or the context menu. Reloading a brief tasks the checks again.
_Avoid_: Request, job

**Check**:
One kind of collection about a subject: DNSSEC, certificate, registration (whois/RDAP), blacklist, or platform.
_Avoid_: Test, scan, probe, whois (in the UI)

**Source**:
The organization that provided a finding, with the links where it can be seen.
_Avoid_: Provider, origin

**Record**:
A raw response from a source (an RDAP document, a DNS answer, a certificate), before a check parses it. Records stay inside the checks.
_Avoid_: Data, payload

**Finding**:
A single value found by a check, together with the sources that back it. A finding is not judged yet.
_Avoid_: Result, data point

## Evaluation

**Grade**:
How much weight a finding can bear: Verified or Unverified.
_Avoid_: Score, trust level, confidence

**Verified**:
The grade of a finding that an authority vouched for, such as a certificate authority or a registry that approved the registrant, rather than one the owner only declared.
_Avoid_: Confirmed, trusted

**Unverified**:
The grade of a finding no authority vouched for. First-party information is unverified unless an authority checked it.
_Avoid_: Unconfirmed, untrusted

**Corroborated**:
Said of a finding that two or more independent sources gave, such as the same organization in the certificate and in the registration.
_Avoid_: Confirmed, duplicated

**First-party information**:
What the website's owner says about themselves, for example registrant details in whois.
_Avoid_: Self-reported data

**Third-party rating**:
What a trusted third party asserts about the website, for example a blacklist entry or a certificate authority's validation.
_Avoid_: Reputation score

**Indicator**:
A condition in a finding that attackers are known to exploit, for example a domain registered less than a year ago, a privacy or proxy registrant, or a disposable email platform. An indicator is always shown as an alert.
_Avoid_: Red flag, threat, risk

**Evidence**:
A finding the user can act on: the finding, with its grade, whether it is corroborated, its category, and its indicators. Evaluation grades the finding and its sources, never the website.
_Avoid_: Intelligence (in the UI), result

## Presentation

**Brief**:
All the evidence about one subject, ordered for the user. The extension popup and the website each show one brief.
_Avoid_: Report, result, assessment

**Category**:
The place a piece of evidence takes in front of the user, by the level of situation awareness it serves: Information, Hint, Decision, or Alert.
_Avoid_: Severity, status

**Information**:
A finding shown impartially, so the user builds their own understanding (for example, the registrant's organization and country).
_Avoid_: Fact, detail

**Hint**:
A guide that explains what a finding means (for example, "registrant information is not verified by default").
_Avoid_: Tip, explanation

**Decision**:
A trustworthiness verdict already reached by the user or a trusted third party (for example, the domain is on a blacklist).
_Avoid_: Score, rating, verdict

**Alert**:
How an indicator is shown: highlighted so the user notices it (for example, "registered less than a year ago").
_Avoid_: Warning, error

## Domain

**Absolute domain name**:
The fully qualified domain name, exactly as visited, subdomains included. It identifies the server and the connection to it.
_Avoid_: Full domain, hostname, URL

**Effective domain name**:
The registrable part of the absolute domain name, per the Public Suffix List. It identifies the entity that controls the website.
_Avoid_: Root domain, base domain, apex
