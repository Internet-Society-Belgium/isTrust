export type ErrorType =
  | "UserError"
  | "SourceError"
  | "FeatureMissingError"
  | "FeatureRequireWebextensionError";

export type UserMessage =
  | "Invalid TLD"
  | "Invalid URL or domain name"
  | "Invalid domain name"
  | "IP addresses are not supported"
  | "Empty URL or domain name"
  | "No TLD";

export function user_error(message: UserMessage) {
  return custom_error(message, "UserError");
}

export function source_error(message: string) {
  return custom_error(message, "SourceError");
}

export function feature_missing_error(message: string) {
  return custom_error(message, "FeatureMissingError");
}

export function feature_require_webextension_error(message: string) {
  return custom_error(message, "FeatureRequireWebextensionError");
}

function custom_error(message: string, type: ErrorType) {
  const error = new Error(message);
  error.name = type;

  return error;
}
