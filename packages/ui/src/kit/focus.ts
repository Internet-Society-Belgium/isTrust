// What the keyboard's Tab stops on: a link, a button that is on, or what sets
// its own Tab stop.
export const TAB_STOP =
  "a[href], button:not(:disabled), [tabindex]:not([tabindex='-1'])";

// A tip, drawn at the end of the page: a `Popover` it sits in keeps open on a
// press on it.
export const TIP = "[data-tip]";
