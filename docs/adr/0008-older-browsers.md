# isTrust runs in Chrome and Edge 99, Firefox 115 and Safari 15.4

Chrome, Edge and Firefox update themselves, so few of their users run an old version, except Firefox ESR. Safari updates only with the system, so iPhones and iPads that can no longer update keep an old one: the iPhone 6s and 7 stop at iOS 15, the iPhone 8 and X at iOS 16. Their users need a second opinion on a website as much as anyone. The apps and the extension support **Chrome and Edge 99, Firefox 115 (ESR) and Safari 15.4** (iOS and iPadOS 15.4, macOS 12.3): the first releases with `Array.prototype.at`, `findLast`, `structuredClone`, an abort reason and cascade layers (`@layer`), which the code and Tailwind's styles use: nothing lowers `@layer`, and a browser without it drops the whole stylesheet.

The list is in one place, `@istrust/browsers-config` (`configs/browsers`). What depends on it reads it there:

- Both apps' Vite `build.target` (`apps/website/astro.config.js`, `apps/webextension/wxt.config.ts`). Syntax and CSS are lowered for these browsers (oklch colours become RGB, but `@layer` stays), whatever Vite's default. APIs are not: one newer than the floor needs a fallback in the code.
- The extension's manifest (`minimum_chrome_version`, `gecko.strict_min_version`, `safari.strict_min_version`), so the stores don't offer it where it would break.
- Lint: `eslint-plugin-compat`, in `@istrust/eslint-config/typescript`, fails `npm run verify` on an API these browsers lack, unless the code checks for it first. It knows whole APIs (`URLPattern`, `CompressionStream`, `Intl.Segmenter`) and some methods, but misses many static and instance methods (`AbortSignal.timeout`, `Promise.withResolvers`, `showPopover`).

An overlay (`CONTEXT.md`) is drawn in the top layer with the Popover API (Chrome 114, Firefox 125, Safari 17). Without it, `kit/dom/overlay.ts` marks the open box `data-popover-open`, and the shared styles show it over the page with the highest `z-index`; the overlay places it in the window either way. Only that fallback sets the mark, so an open box shows whatever `@supports` says: the JavaScript's test and the CSS's can't disagree. The E2E tests run tips and popovers with the Popover API removed (`without popovers` in `tests/e2e-chrome/tests/website.spec.ts`).

Tailwind CSS v4 is built for Safari 16.4, Chrome 111 and Firefox 128. Since v4.1 it falls back where a feature is missing (`color-mix`, `@property`): older browsers get approximate colours and plainer gradients and shadows, on a page that works. One fallback breaks: `currentColor` with an opacity (`bg-current/10`) becomes the solid colour and hides what it is behind, so a tint of the text colour is an `after:` layer with `after:bg-current` and an opacity.

## Considered Options

- **Support only what Tailwind v4 and popovers need (Chrome 114, Firefox 128, Safari 17).** Rejected: it leaves out every iPhone that stops at iOS 15 or 16, to save one fallback.
- **Go below Safari 15.4.** Rejected: it would take Tailwind v3 and polyfills for several APIs, for very few users.
- **A popover polyfill (`@oddbird/popover-polyfill`).** Rejected: the overlay already places its box and handles Escape and presses elsewhere, so showing and hiding the box is all that is missing.

## Consequences

- Moving the floor is one change, in `configs/browsers/index.js`, and a new decision here.
- An API or CSS feature newer than the floor needs a fallback or a decision. Lint catches some, not all: check MDN or caniuse first.
- Without popovers, the box is not in the top layer: an ancestor with a `transform`, `filter` or `backdrop-filter` becomes what a `fixed` box is placed from, and it shows in the wrong place. Keep those off what holds a tip or a popover.
- The E2E tests run the current Chrome only, with popovers removed for the fallback. Check a change to overlays or styles in an old Firefox ESR or Chromium, or on an old iPhone.
- On iOS, Safari's version is the system's: the iOS app's deployment target, which `safari-web-extension-converter` sets (`apps/webextension/scripts/generate_xcode.js`), must stay at iOS 15.4 or lower.
