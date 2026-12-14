import * as blacklist from "./blacklist";
import * as certificate from "./certificate";
import { defineCheck, findings, key } from "./check";
import * as dnssec from "./dnssec";
import { OWNER } from "./owner/keys";
import { label_owner } from "./owner/labels";
import * as provider from "./provider";
import { ProviderType } from "./provider/type";
import { Finding } from "./type";
import * as whois from "./whois";

const some = <T>(value: T | undefined) => (value === undefined ? [] : [value]);

const REGISTRATION = key<Finding<string>, "domain">(
  "domain.registration",
  "domain",
);
const DNSSEC = key<Finding<boolean>, "server">("server.dnssec", "server");
const BLACKLIST = key<Finding<boolean>, "server">("server.blacklist", "server");
const PROVIDER_TYPE = key<Finding<ProviderType>, "provider">(
  "provider.type",
  "provider",
);

export const CHECKS = {
  whois: defineCheck({
    id: "whois",
    scope: "effective",
    keys: {
      registration: REGISTRATION,
      ...OWNER,
    },
    async run(name, env) {
      const data = await whois.get_data(name, env.cache, env.canBypassCORS);
      return await label_owner(
        findings(
          [REGISTRATION, data.registrations],
          [OWNER.individual, data.individuals],
          [OWNER.organization, data.organizations],
          [OWNER.country, data.countries],
        ),
        env.cache,
      );
    },
  }),

  certificate: defineCheck({
    id: "certificate",
    scope: "effective",
    keys: OWNER,
    async run(name, env) {
      const data = await certificate.get_data(name, env.canBypassCORS);
      return await label_owner(
        findings(
          [OWNER.individual, data?.individuals ?? []],
          [OWNER.organization, data?.organizations ?? []],
          [OWNER.country, data?.countries ?? []],
        ),
        env.cache,
      );
    },
  }),

  dnssec: defineCheck({
    id: "dnssec",
    scope: "absolute",
    keys: {
      dnssec: DNSSEC,
    },
    async run(name, env) {
      const data = await dnssec.get_data(name, env.canBypassCORS);
      return findings([DNSSEC, some(data?.valid)]);
    },
  }),

  blacklist: defineCheck({
    id: "blacklist",
    scope: "absolute",
    keys: {
      blacklist: BLACKLIST,
    },
    async run(name) {
      const data = await blacklist.get_data(name);
      return findings([BLACKLIST, some(data.blocked)]);
    },
  }),

  provider: defineCheck({
    id: "provider",
    scope: "absolute",
    keys: {
      type: PROVIDER_TYPE,
    },
    async run(name, env) {
      const data = await provider.get_data(name, env.cache);
      return findings([PROVIDER_TYPE, data.providers]);
    },
  }),
} as const;
