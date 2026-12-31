// A page (a detached window, a Firefox for Android tab), Safari's iPhone sheet, or a toolbar popup.
export type Layout = "page" | "sheet" | "popup";

// Only what is known before the first paint: `getPlatformInfo` answers after it.
export function layout(): Layout {
  if (new URLSearchParams(window.location.search).has("q")) return "page";
  if (
    import.meta.env.BROWSER === "firefox" &&
    navigator.userAgent.includes("Android")
  )
    return "page";
  if (import.meta.env.BROWSER === "safari-ios") return "sheet";
  return "popup";
}
