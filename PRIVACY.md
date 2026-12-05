# isTrust - PRIVACY POLICY

The isTrust browser addon and the isTrust website https://istrust.org (collectively named hereafter the "software") are operated by Internet Society Chapter Belgium vzw/asbl (“ISOC.be”), registered in Belgium under company number 0728.764.958, established Notelaarsstraat 285 rue du Noyer, 1000 Brussels (hereafter "we" or "us").

This software respects your privacy as much as possible. By design, we only process the minimum data necessary for your use of the software.

## Privacy by design

- **Checks only run when you ask.** The software never checks a website on its own, and does not run in the background. A check runs only when you open the browser addon on the current tab, choose "isTrust" in the context menu of a page, link, selection, image or video, or search for a domain name on the website.
- **No isTrust server.** The software runs entirely in your browser. It calls the services listed below directly. No data about your use of the software, and no domain name you check, is sent to us.
- **Visit history stays in your browser.** The browser addon shows when you first visited a website and how often you visit it. It reads these figures from your browser's own history, with your browser's permission. We do not keep any history of our own, and do not send it anywhere. This feature is not available in Safari, nor on the website.

## Services contacted during a check

During a check, the software calls several services to gather information about the domain name you check. Each of them receives the domain name being checked and, like any website you visit, the IP address of your device and the technical information your browser sends with every request. The website can only use the services that accept requests from a web page, so it uses fewer of them than the browser addon.

1. DOMAIN. For the domain info, the official services of the TLD (top level domain) are consulted, and services referenced by them. isTrust gets the list of official services from IANA, being the “Internet Assigned Numbers Authority” and sole global coordinator for Domain Name Services (DNS). You can find the list of TLDs here: https://www.iana.org/domains/root/db.

   A first way to consult domain information is to use the RDAP protocol; isTrust gets the list of TLDs supporting the RDAP protocol from https://data.iana.org/rdap/dns.json. For example, if you go to https://be.brussels, we will get data of this domain name from https://rdap.nic.brussels/. See https://docs.dnsbelgium.be/gtld/rdap/introduction.html for more info. For certain TLDs, the service referenced by IANA can itself provide some basic information only, and refers to a second service (for instance the registrar of the domain name) to retrieve more information. When there’s no RDAP, the official TLD can provide a public API or WHOIS or similar service. For instance for a “.be” website, the public API of DNS Belgium (https://api.dnsbelgium.be) is consulted; it receives the domain name and, from the browser addon, the identifier of its registrant as published by DNS Belgium. The website also sends the domain name to this API, but your browser blocks its answer.

2. SECURITY. To check and collect information on HTTPS certificates, the software consults public Certificate Transparency search services: Cert Spotter by SSLMate (https://api.certspotter.com), crt.sh (https://crt.sh) and MerkleMap (https://api.merklemap.com). They receive the domain name. The website only uses Cert Spotter.

3. DNSSEC. To check whether the domain name is protected by DNSSEC, the software sends a DNS query for the domain name to one public DNS-over-HTTPS resolver, chosen at random from a list that includes DNS4EU, Wikimedia DNS, SWITCH, DNS4all, CZ.NIC, Restena, dnscrypt.ca, the Foundation for Applied Privacy, Digitale Gesellschaft, Cloudflare, DNS.SB, Mullvad and Control D. To answer, the resolver queries the name servers of the domain name, which may be operated by the owner of the website being checked.

4. BLACKLIST. To check whether the domain name is known as malicious, the software consults the Quad9 threat-blocking service (https://api.quad9.net). It receives the domain name.

5. PUBLIC LISTS. The software downloads complete public lists and compares the domain name with them on your device: the Public Suffix List (https://publicsuffix.org), a list of disposable email domains (https://github.com/disposable/disposable-email-domains), a list of URL shorteners (https://github.com/hagezi/dns-blocklists) and a list of privacy and proxy registration services maintained by ISOC.be (https://github.com/Internet-Society-Belgium/whois-proxy). These downloads do not include the domain name you check. The lists are hosted by GitHub, except the Public Suffix List.

The collection and processing of your data by the services above will be done under their sole responsibility (as separate data controllers). We invite you to read the privacy notices and other documents published on their websites for that purpose.

## Data stored on your device

To avoid downloading them at every check, the browser addon and the website keep the public lists above, the list of RDAP services from IANA, and the date of their last download in the local storage of your browser. They are refreshed after 1 to 30 days, depending on the list. This storage stays on your device and is never sent to us. It does not contain the domain names you check nor the results of the checks. You can remove it by clearing the site data of your browser, or by removing the browser addon.

## Cookies

We do not use any "cookie", on the browser addon or on the website. The website does not use any analytics or tracking tool.

If you have any question about the processing of your personal data (including about your rights to access and to rectification on the data, and your other rights) feel free to contact DPO@isoc.be. Alternatively you can always contact the Belgian Data Protection Authority (https://www.dataprotectionauthority.be/citizen).
