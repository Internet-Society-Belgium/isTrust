# Visit history comes from the browser, not from isTrust

Past interactions build trust, and a first visit to a site the user believes they know is a sign of phishing (thesis §6.1.2.5.1). The extension shows the first visit and how often the user visits, read from the browser's own history (`browser.history`). isTrust keeps no history of its own and sends none anywhere. The figures can be wrong (history cleared, another device, another browser), and we accept that: tracking visits independently would make isTrust a store of the user's browsing, which is the privacy cost the thesis refused.

## Consequences

- A visit finding is an estimate from known data. Its source is the browser (Firefox, Google Chrome, Microsoft Edge, Safari), so the user can see where it comes from.
- Reading the history is an optional permission. Installing the extension doesn't ask for it: until the user grants it with the button in the Visit section, the section shows that button in place of the visits, and the history check doesn't run. The popup opens again when the permission is granted or revoked. A user who updates from a version that required the permission keeps it. The Firefox build also runs on Android, so its manifest offers the permission there too, where the popup doesn't ask for it.
- Where the browser has no history API for extensions (Safari, Firefox on Android), the extension has no visit history and says the browser doesn't share it. We don't fill the gap with our own storage.
- The website has no visit history at all, and points to the extension.
- The history check is not one of the checks every app runs: `lookup.history(reader)` builds it from the reader the extension gives, and the Visit section runs it (ADR-0006). The reader gives only the browser's name and the dates: the check builds the finding and its source.
