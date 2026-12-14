import { key } from "./check";
import { ProviderType } from "./provider/type";
import { Finding, OwnerFinding } from "./type";

// Every key, by subject. The Owner keys are shared by every check that finds
// owner names (whois and the certificate), so their findings merge.
export const keys = {
  owner: {
    individual: key<OwnerFinding<string>>()("owner", "individual"),
    organization: key<OwnerFinding<string>>()("owner", "organization"),
    country: key<OwnerFinding<string>>()("owner", "country"),
  },
  domain: {
    registration: key<Finding<string>>()("domain", "registration"),
    history: key<Finding<string[]>>()("domain", "history"),
  },
  server: {
    dnssec: key<Finding<boolean>>()("server", "dnssec"),
    blacklist: key<Finding<boolean>>()("server", "blacklist"),
  },
  provider: {
    type: key<Finding<ProviderType>>()("provider", "type"),
  },
};
