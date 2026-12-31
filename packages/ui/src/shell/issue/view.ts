import type { App } from "@/shell/app";
import i18n, { type Translated } from "@istrust/i18n";
import type * as lookup from "@istrust/lookup";
import { UnavailableError } from "./unavailable";
import { issue_bug, issue_feature, issue_url } from "./url";

export type IssueView =
  | { kind: "message"; text: string }
  | { kind: "note"; text: string }
  | { kind: "get"; text: string; href: string }
  | { kind: "report"; text: string; href: string };

// What an issue is shown in: its report and its translation need it.
export type IssueEnv = { lang: string; app: App; check?: string };

const report = (error: Error, env: IssueEnv): IssueView => ({
  kind: "report",
  text: i18n("Unexpected error", env.lang),
  href: issue_url("bug", issue_bug(error.message, env.app, env.check)),
});

// One entry per kind of lookup error: a new kind doesn't compile without it.
const BY_TYPE: Record<
  lookup.ErrorType,
  (error: Error, env: IssueEnv) => IssueView
> = {
  // Only `user_error` names an error so, and its message is a key.
  UserError: (error, { lang }) => ({
    kind: "message",
    text: i18n(error.message as Translated, lang),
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

export function issue_view(error: Error, env: IssueEnv): IssueView {
  if (error instanceof UnavailableError) {
    return error.link === undefined
      ? { kind: "note", text: error.description }
      : { kind: "get", text: error.description, href: error.link };
  }
  const by_type = BY_TYPE[error.name as lookup.ErrorType] as
    (typeof BY_TYPE)[lookup.ErrorType] | undefined;
  return (by_type ?? report)(error, env);
}
