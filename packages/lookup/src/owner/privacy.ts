const PRIVACY_PATTERN = ["redacted for privacy"];

export function is_privacy(name: string) {
  return PRIVACY_PATTERN.some((pattern) => new RegExp(pattern, "i").test(name));
}
