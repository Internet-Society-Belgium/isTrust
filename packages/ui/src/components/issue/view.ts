import i18n from "@istrust/i18n";
import type * as lookup from "@istrust/lookup";
import { issueBug, issueFeature, issueURL, type App } from "./url";

// What an error shows: the user's own mistake, a note, where to get what is
// missing, or a link to report it.
export type IssueView =
  | { kind: "message"; text: string }
  | { kind: "note"; text: string }
  | { kind: "get"; text: string; href: string }
  | { kind: "report"; text: string; href: string };

// lookup's messages about what the user typed, translated.
// shortcut: a new `user_error` message shows in English until it is added
// here; derive the list from lookup once it exports its messages.
// eslint-disable-next-line no-unused-vars
const USER_MESSAGES: Partial<Record<string, (lang: string) => string>> = {
  "Invalid TLD": (lang) => i18n("Invalid TLD", lang),
  "Invalid URL or domain name": (lang) =>
    i18n("Invalid URL or domain name", lang),
  "Invalid domain name": (lang) => i18n("Invalid domain name", lang),
  "IP addresses are not supported": (lang) =>
    i18n("IP addresses are not supported", lang),
  "Empty URL or domain name": (lang) => i18n("Empty URL or domain name", lang),
  "No TLD": (lang) => i18n("No TLD", lang),
};

type Where = { lang: string; app: App; check?: string };

const report = (error: Error, where: Where): IssueView => ({
  kind: "report",
  text: i18n("Unexpected error", where.lang),
  href: issueURL("bug", issueBug(error.message, where.app, where.check)),
});

// One entry per kind of lookup error: a new kind doesn't compile without it.
const BY_TYPE: Record<
  lookup.ErrorType,
  // eslint-disable-next-line no-unused-vars
  (error: Error, where: Where) => IssueView
> = {
  UserError: (error, { lang }) => ({
    kind: "message",
    text: USER_MESSAGES[error.message]?.(lang) ?? error.message,
  }),
  FeatureRequireWebextensionError: (_, { lang }) => ({
    kind: "get",
    text: i18n("Only available in the extension", lang),
    href: "#_get",
  }),
  FeatureMissingError: (error, { lang }) => ({
    kind: "report",
    text: i18n("Feature not available", lang),
    href: issueURL("enhancement", issueFeature(error.message)),
  }),
  SourceError: report,
};

// Why the app lacks something (the brief's `unavailable_error`), as the app
// gave it, already translated.
type Unavailable = Error & { description: string; link?: string };

const is_unavailable = (error: Error): error is Unavailable =>
  error.name === "UnavailableError";

export function issue_view(error: Error, where: Where): IssueView {
  if (is_unavailable(error)) {
    return error.link === undefined
      ? { kind: "note", text: error.description }
      : { kind: "get", text: error.description, href: error.link };
  }
  const by_type = BY_TYPE[error.name as lookup.ErrorType] as
    (typeof BY_TYPE)[lookup.ErrorType] | undefined;
  return (by_type ?? report)(error, where);
}
