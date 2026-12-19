import { Findings, findings, Key } from "../check";
import { keys } from "../keys";
import { Cache, Label, OwnerFinding, Source } from "../type";
import { is_privacy } from "./privacy";
import { matches_proxy, proxy_patterns } from "./proxy";

export { expire, update } from "./proxy";

const PRIVACY_SOURCE: Source = {
  organization: "isTrust",
  country: "BE",
  links: ["https://istrust.org/"],
};

const PROXY_SOURCE: Source = {
  organization: "Internet Society Belgium",
  country: "BE",
  links: ["https://github.com/Internet-Society-Belgium/whois-proxy"],
};

// Labels the Owner names in `found`, the same way whichever check found them:
// `privacy` on organizations, `proxy` on organizations and individuals.
// Returns new findings; other keys are passed through unchanged.
export async function label_owner(
  found: Findings,
  cache: Cache,
): Promise<Findings> {
  const patterns = await proxy_patterns(cache);

  const label = (k: Key<unknown>, finding: OwnerFinding<string>) => {
    const labels: Label[] = [...(finding.labels ?? [])];
    if (k.id === keys.owner.organization.id && is_privacy(finding.value)) {
      labels.push({ id: "privacy", source: PRIVACY_SOURCE });
    }
    if (matches_proxy(finding.value, patterns)) {
      labels.push({ id: "proxy", source: PROXY_SOURCE });
    }
    return labels.length > 0 ? { ...finding, labels } : finding;
  };

  const pairs = found
    .entries()
    .map(([k, values]): [Key<unknown>, unknown[]] =>
      k.id === keys.owner.organization.id || k.id === keys.owner.individual.id
        ? [k, (values as OwnerFinding<string>[]).map((f) => label(k, f))]
        : [k, values],
    );

  return findings(...pairs);
}
