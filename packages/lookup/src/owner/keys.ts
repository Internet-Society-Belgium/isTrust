import { key } from "../check";
import { OwnerFinding } from "../type";

// The Owner keys, shared by every check that finds owner names (whois and the
// certificate), so their findings merge into the same rows.
export const OWNER = {
  individual: key<OwnerFinding<string>, "owner">("owner.individual", "owner"),
  organization: key<OwnerFinding<string>, "owner">(
    "owner.organization",
    "owner",
  ),
  country: key<OwnerFinding<string>, "owner">("owner.country", "owner"),
};
