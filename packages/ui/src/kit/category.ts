import type { RuleCategory } from "@istrust/rules";

// The text colour of a rule's category: none for a neutral one. Written out in
// full, so Tailwind finds the classes.
export const CATEGORY_TEXT: Record<RuleCategory, string | undefined> = {
  positive: "text-positive",
  caution: "text-caution",
  negative: "text-negative",
  neutral: undefined,
};
