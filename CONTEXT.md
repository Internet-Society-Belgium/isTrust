# isTrust

isTrust helps a user decide for themselves whether a website is trustworthy, by showing what the website's owner and independent third parties say about its domain. The domain language follows the thesis _Empower users to identify phishing websites_ (Taes, 2025).

## Trust

**Trustworthiness**:
Whether the entity behind a website can be trusted, not only whether the connection to it is secure. A website can be fully secure and still be run by a malicious owner.
_Avoid_: Safety, security score

**Human firewall**:
The principle that the user, not isTrust, makes the decision on whether a website is trustworthy. isTrust gives them the situation awareness to make it.
_Avoid_: Automatic detection, classifier

## Evidence

**Check**:
One kind of evidence gathered about a domain: DNSSEC, certificate, registration (whois/RDAP), blacklist, or platform.
_Avoid_: Test, scan, probe, whois (in the UI)

**Source**:
The organization that provided a piece of evidence, with the links where it can be seen.
_Avoid_: Provider, origin

**Finding**:
A single value found by a check, together with the sources that back it.
_Avoid_: Result, data point

**Verified**:
Said of a finding that an authority vouched for, such as a certificate authority or a registry that approved the registrant, rather than one the owner only declared.
_Avoid_: Confirmed, trusted

**First-party information**:
What the website's owner says about themselves, for example registrant details in whois.
_Avoid_: Self-reported data

**Third-party rating**:
What a trusted third party asserts about the website, for example a blacklist entry or a certificate authority's validation.
_Avoid_: Reputation score

**Proxy service**:
An organization that registers a domain in its own name so the real owner stays hidden. The registrant's country is then the proxy's, not the owner's.
_Avoid_: Privacy service (one that only redacts the registrant's details)

**Country role**:
Why a country is tied to the owner: where its place of business is (certificate subject country) or where it is incorporated (certificate jurisdiction). Stored in the finding's `meta` under the key `role`; only certificates set it, because only they state either fact.
_Avoid_: Country type

## Presentation

**Category**:
The place a finding takes in front of the user, by the level of situation awareness it serves: Information, Hint, Decision, or Alert.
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
A finding or hint that attackers are known to exploit, highlighted so the user notices it (for example, a domain registered less than a year ago).
_Avoid_: Warning, error

## Domain

**Absolute domain name**:
The fully qualified domain name, exactly as visited, subdomains included. It identifies the server and the connection to it.
_Avoid_: Full domain, hostname, URL

**Effective domain name**:
The registrable part of the absolute domain name, per the Public Suffix List. It identifies the entity that controls the website.
_Avoid_: Root domain, base domain, apex
