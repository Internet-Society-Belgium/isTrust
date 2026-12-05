# Checks run only when the user asks

isTrust never checks a website on its own. Checks run when the user opens the popup on the active tab, picks a domain from the context menu, or searches on the website. Almost every check calls a third party (DNS-over-HTTPS resolvers, RDAP, certificate logs, Quad9), so checking every page automatically would hand the user's whole browsing history to those services (thesis §7.1.3.2). The cost is that isTrust relies on the user to notice that a website is suspicious and open it (§7.1.3.1).

## Considered Options

- **Check every page in the background and warn when something looks wrong.** Rejected: it leaks the browsing history to every source, and it would push isTrust towards automated verdicts, against the human firewall (ADR-0001).

## Consequences

- The extension asks for `activeTab` and `contextMenus`, not for access to every tab's navigation. A feature that needs to run on page load needs a new decision, not just a new permission.
- The DNSSEC check reaches the domain's own name servers, through the DNS-over-HTTPS resolver, and those may be run by the website owner. That can tell an attacker the link was opened (§7.1.3.3), one more reason not to run checks unasked. No check fetches the website itself: the certificate check queries Certificate Transparency search services only.
