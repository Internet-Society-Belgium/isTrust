# Visit history comes from the browser, not from isTrust

Past interactions build trust, and a first visit to a site the user believes they know is a sign of phishing (thesis §6.1.2.5.1). The extension shows the first visit and how often the user visits, read from the browser's own history (`browser.history`). isTrust keeps no history of its own and sends none anywhere. The figures can be wrong (history cleared, another device, another browser), and we accept that: tracking visits independently would make isTrust a store of the user's browsing, which is the privacy cost the thesis refused.

## Consequences

- A visit finding is an estimate from known data. Its source is the browser the extension is built for, shown as "Your browser" followed by that name, muted and in brackets (Chrome, Microsoft Edge, Firefox, Safari). The Chrome build runs in any Chromium browser, such as Brave or Opera, and names each Chrome, so the user can see where it comes from.
- Where the browser has no history API for extensions (Safari, Firefox on Android), the extension has no visit history and says the browser doesn't share it. We don't fill the gap with our own storage.
- The website has no visit history at all, and points to the extension.
- The history check is not one of the checks every app runs: `lookup.history(reader)` builds it from the reader the extension gives, and the Visit section runs it (ADR-0006). The reader gives only the browser's name and the dates: the check builds the finding and its source.
