import type { App } from "@/shell/app";
import i18n from "@istrust/i18n";
import type * as lookup from "@istrust/lookup";
import { UnavailableError } from "./unavailable";
import { issue_bug, issue_feature, issue_url } from "./url";

export type IssueView =
  | { kind: "message"; text: string }
  | { kind: "note"; text: string }
  | { kind: "get"; text: string; href: string }
  | { kind: "report"; text: string; href: string };

const USER_MESSAGES: Record<lookup.UserMessage, (lang: string) => string> = {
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
  href: issue_url("bug", issue_bug(error.message, where.app, where.check)),
});

// One entry per kind of lookup error: a new kind doesn't compile without it.
const BY_TYPE: Record<
  lookup.ErrorType,
  (error: Error, where: Where) => IssueView
> = {
  UserError: (error, { lang }) => ({
    kind: "message",
    text:
      (USER_MESSAGES as Partial<Record<string, (lang: string) => string>>)[
        error.message
      ]?.(lang) ?? error.message,
  }),
  FeatureRequireWebextensionError: (_, { lang }) => ({
    kind: "get",
    text: i18n("Only available in the extension", lang),
    href: "#_get",
  }),
  FeatureMissingError: (error, { lang }) => ({
    kind: "report",
    text: i18n("Feature not available", lang),
    href: issue_url("enhancement", issue_feature(error.message)),
  }),
  SourceError: report,
};

export function issue_view(error: Error, where: Where): IssueView {
  if (error instanceof UnavailableError) {
    return error.link === undefined
      ? { kind: "note", text: error.description }
      : { kind: "get", text: error.description, href: error.link };
  }
  const by_type = BY_TYPE[error.name as lookup.ErrorType] as
    (typeof BY_TYPE)[lookup.ErrorType] | undefined;
  return (by_type ?? report)(error, where);
}
