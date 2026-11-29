# Visit history comes from the browser, not from isTrust

Past interactions build trust, and a first visit to a site the user believes they know is a sign of phishing (thesis §6.1.2.5.1). The extension shows the first visit and how often the user visits, read from the browser's own history (`browser.history`). isTrust keeps no history of its own and sends none anywhere. The figures can be wrong (history cleared, another device, another browser), and we accept that: tracking visits independently would make isTrust a store of the user's browsing, which is the privacy cost the thesis refused.

## Consequences

- A visit finding is an estimate from known data. Its source is the browser (Firefox, Google Chrome, Microsoft Edge, Safari), so the user can see where it comes from.
- Where the browser doesn't grant the `history` permission (Safari), the extension has no visit history. We don't fill the gap with our own storage.
- The website has no visit history at all.
