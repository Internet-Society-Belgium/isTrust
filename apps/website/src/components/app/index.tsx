// https://github.com/PeculiarVentures/x509#%EF%B8%8F-reflect-polyfill-required
import "reflect-metadata";
import i18n from "@istrust/i18n";
import * as lookup from "@istrust/lookup";
import { AlertBanners, AlertRow } from "@istrust/ui/alert/index";
import { Country } from "@istrust/ui/country/index";
import { DatePastPeriod } from "@istrust/ui/date/index";
import { HeaderDomain } from "@istrust/ui/header/index";
import {
  IconBriefcase,
  IconCalendar1,
  IconCalendarCheck,
  IconMapPin,
  IconShield,
  IconShieldCheck,
  IconShieldX,
  IconUser,
} from "@istrust/ui/icon/index";
import { Issue, IssueLink } from "@istrust/ui/issue/index";
import { ListAdditionalItem } from "@istrust/ui/list/index";
import { SearchBar } from "@istrust/ui/search/index";
import {
  Section,
  SectionItem,
  SectionItemNotAvailable,
} from "@istrust/ui/section/index";
import { Source } from "@istrust/ui/source/index";
import { TermDNSSEC } from "@istrust/ui/term/index";
import {
  createResource,
  createSignal,
  ErrorBoundary,
  Match,
  onMount,
  resetErrorBoundaries,
  Show,
  Suspense,
  Switch,
} from "solid-js";

const cache: lookup.Cache = {
  set: async (key: string, value: string) => {
    return new Promise<void>((resolve) => {
      localStorage.setItem(key, value);
      resolve();
    });
  },
  get: async (key: string) => {
    return new Promise<string | undefined>((resolve) => {
      const item = localStorage.getItem(key);
      if (item === null) {
        resolve(undefined);
      } else {
        resolve(item);
      }
    });
  },
  clear: async (prefix: string) => {
    return new Promise<void>((resolve) => {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key === null) continue;

        if (key.startsWith(prefix)) {
          localStorage.removeItem(key);
        }
      }

      resolve();
    });
  },
};

const env: lookup.Env = { cache, canBypassCORS: false };

// Runs a check on the domain name its scope asks for.
function run(
  check: lookup.Check<unknown>,
  domain: { absolute: string; effective: string },
) {
  return check.run(domain[check.scope], env);
}

export function App(props: { lang: string }) {
  const [searchQuery, setSearchQuery] = createSignal<{
    text: string;
    clearCache: boolean;
  }>();

  const [initValue, setInitValue] = createSignal<string>();
  const [debug, setDebug] = createSignal<boolean>(false);

  onMount(() => {
    const hash = window.location.hash.replace(/^#/, "").trim();
    if (hash !== "" && !hash.startsWith("_")) {
      setInitValue(hash);
    }

    const urlSearchParams = new URLSearchParams(window.location.search);
    if (urlSearchParams.get("debug") !== null) {
      setDebug(true);
    }
  });

  const [domain, { mutate: mutateDomain }] = createResource(
    searchQuery,
    async (query) => {
      if (query.clearCache) {
        localStorage.clear();
      }

      try {
        return await lookup.get_domain(query.text, cache);
      } catch (error) {
        reset();
        throw error;
      }
    },
  );

  const [blacklistData, { mutate: mutateBlacklistData }] = createResource(
    () => (domain.state === "ready" ? domain() : undefined),
    async (domain) => {
      return await run(lookup.CHECKS.blacklist, domain);
    },
  );

  const [providerData, { mutate: mutateProviderData }] = createResource(
    () => (domain.state === "ready" ? domain() : undefined),
    async (domain) => {
      return await run(lookup.CHECKS.provider, domain);
    },
  );

  const [whoisData, { mutate: mutateWhoisData }] = createResource(
    () => (domain.state === "ready" ? domain() : undefined),
    async (domain) => {
      return await run(lookup.CHECKS.whois, domain);
    },
  );

  const [certificateData, { mutate: mutateCertificateData }] = createResource(
    () => (domain.state === "ready" ? domain() : undefined),
    async (domain) => {
      return await run(lookup.CHECKS.certificate, domain);
    },
  );

  const [dnssecData, { mutate: mutateDnssecData }] = createResource(
    () => (domain.state === "ready" ? domain() : undefined),
    async (domain) => {
      return await run(lookup.CHECKS.dnssec, domain);
    },
  );

  // An Owner row merges whois and the certificate. Undefined until one of
  // them has resolved; reading both keeps the row loading until both have.
  // The Owner findings of whois and the certificate, merged, once either has
  // resolved.
  const ownerFound = () => {
    const found = [certificateData(), whoisData()].filter(
      (data) => data !== undefined,
    );
    return found.length > 0 ? lookup.merge(...found) : undefined;
  };
  const owner = <F,>(k: lookup.Key<F>) => ownerFound()?.get(k);

  const search = (text: string) => {
    if (
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      navigator.storage !== undefined &&
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      navigator.storage.persist !== undefined
    ) {
      navigator.storage.persist().catch(console.error);
    }

    window.location.hash = text;

    setSearchQuery({ text, clearCache: false });

    resetErrorBoundaries();
  };

  const reload = () => {
    const oldQuery = searchQuery();
    if (oldQuery === undefined) return;

    reset();

    setSearchQuery({ text: oldQuery.text, clearCache: true });
  };

  const reset = () => {
    mutateDomain();
    mutateBlacklistData();
    mutateProviderData();
    mutateWhoisData();
    mutateCertificateData();
    mutateDnssecData();
  };

  return (
    <div class="xs:w-sm relative flex w-xs flex-col gap-2">
      <ErrorBoundary
        fallback={(error: Error) => (
          <div class="bg-container ring-border rounded-lg p-4 ring-1">
            <div class="relative h-8 p-1">
              <Issue lang={props.lang} error={error} />
            </div>
          </div>
        )}
      >
        <SearchBar
          lang={props.lang}
          initValue={initValue()}
          reload={() => {
            reload();
          }}
          search={(text) => {
            search(text);
          }}
        />

        <div class="bg-container ring-border rounded-lg p-4 ring-1">
          <div class="flex flex-col">
            <HeaderDomain lang={props.lang} domain={domain()} />

            <AlertBanners lang={props.lang} found={blacklistData()} />

            <AlertBanners lang={props.lang} found={providerData()} />

            <AlertBanners lang={props.lang} found={certificateData()} />

            <div class="flex flex-col gap-1">
              <Section title={i18n("Owner", props.lang)}>
                <SectionItem
                  testid="individual"
                  lang={props.lang}
                  title={i18n("Individual name", props.lang)}
                  description={<>{i18n("Individual name", props.lang)}</>}
                  prefix={<IconUser />}
                  findings={owner(lookup.OWNER.individual)}
                  suffix={(individual) => (
                    <Source lang={props.lang} finding={individual} owner />
                  )}
                >
                  {(individual, index) => (
                    <ListAdditionalItem index={index}>
                      <AlertRow
                        lang={props.lang}
                        found={ownerFound()}
                        k={lookup.OWNER.individual}
                        value={individual.value}
                      >
                        {individual.value}
                      </AlertRow>
                    </ListAdditionalItem>
                  )}
                </SectionItem>

                <SectionItem
                  testid="organization"
                  lang={props.lang}
                  title={i18n("Organization name", props.lang)}
                  description={<>{i18n("Organization name", props.lang)}</>}
                  prefix={<IconBriefcase />}
                  findings={owner(lookup.OWNER.organization)}
                  suffix={(organization) => (
                    <Source lang={props.lang} finding={organization} owner />
                  )}
                >
                  {(organization, index) => (
                    <ListAdditionalItem index={index}>
                      <AlertRow
                        lang={props.lang}
                        found={ownerFound()}
                        k={lookup.OWNER.organization}
                        value={organization.value}
                      >
                        {organization.value}
                      </AlertRow>
                    </ListAdditionalItem>
                  )}
                </SectionItem>

                <SectionItem
                  testid="country"
                  lang={props.lang}
                  title={i18n("Country of residence", props.lang)}
                  description={<>{i18n("Country of residence", props.lang)}</>}
                  prefix={<IconMapPin />}
                  findings={owner(lookup.OWNER.country)}
                  suffix={(country) => (
                    <Source lang={props.lang} finding={country} owner />
                  )}
                >
                  {(country, index) => (
                    <ListAdditionalItem index={index}>
                      <Country
                        lang={props.lang}
                        value={country.value}
                        type="text"
                      />
                    </ListAdditionalItem>
                  )}
                </SectionItem>
              </Section>

              <Section title={i18n("Domain", props.lang)}>
                <SectionItem
                  testid="registration"
                  lang={props.lang}
                  title={i18n("Registration", props.lang)}
                  description={<>{i18n("Registration", props.lang)}</>}
                  prefix={<IconCalendar1 />}
                  findings={whoisData()?.get(
                    lookup.CHECKS.whois.keys.registration,
                  )}
                  suffix={(registration) => (
                    <Source lang={props.lang} finding={registration} />
                  )}
                >
                  {(registration, index) => (
                    <AlertRow
                      lang={props.lang}
                      found={whoisData()}
                      k={lookup.CHECKS.whois.keys.registration}
                      value={registration.value}
                    >
                      <Switch>
                        <Match when={index === 0}>
                          {i18n("Registered", props.lang)}{" "}
                          <DatePastPeriod
                            lang={props.lang}
                            date={registration.value}
                          />
                        </Match>
                        <Match when={true}>
                          {i18n("and", props.lang)}{" "}
                          <DatePastPeriod
                            lang={props.lang}
                            date={registration.value}
                          />
                        </Match>
                      </Switch>
                    </AlertRow>
                  )}
                </SectionItem>

                <SectionItem
                  testid="dnssec"
                  lang={props.lang}
                  title={`${i18n("Protection with", props.lang)} DNSSEC`}
                  description={
                    <>
                      {i18n("Protection with", props.lang)}{" "}
                      <TermDNSSEC lang={props.lang} />
                    </>
                  }
                  prefix={
                    <Suspense fallback={<IconShield />}>
                      <Show
                        when={dnssecData()
                          ?.get(lookup.CHECKS.dnssec.keys.dnssec)
                          .at(0)}
                        fallback={<IconShield />}
                      >
                        {(valid) => (
                          <Switch>
                            <Match when={valid().value}>
                              <IconShieldCheck />
                            </Match>
                            <Match when={!valid().value}>
                              <IconShieldX />
                            </Match>
                          </Switch>
                        )}
                      </Show>
                    </Suspense>
                  }
                  findings={dnssecData()
                    ?.get(lookup.CHECKS.dnssec.keys.dnssec)
                    .at(0)}
                  suffix={(valid) => (
                    <Source lang={props.lang} finding={valid} />
                  )}
                >
                  {(valid) => (
                    <Switch>
                      <Match when={valid.value}>
                        {i18n("Protected with", props.lang)}{" "}
                        <TermDNSSEC lang={props.lang} />
                      </Match>
                      <Match when={!valid.value}>
                        {i18n("Not protected with", props.lang)}{" "}
                        <TermDNSSEC lang={props.lang} />
                      </Match>
                    </Switch>
                  )}
                </SectionItem>
              </Section>

              <Section
                title={i18n("Visit", props.lang)}
                suffix={
                  <IssueLink href="#_get">
                    {i18n("Only available in the extension", props.lang)}
                  </IssueLink>
                }
              >
                <SectionItemNotAvailable
                  testid="first-visit"
                  title={i18n("First visit", props.lang)}
                  prefix={<IconCalendar1 />}
                />

                <SectionItemNotAvailable
                  testid="visit-frequency"
                  title={i18n("Frequency of visits", props.lang)}
                  prefix={<IconCalendarCheck />}
                />
              </Section>

              <Show when={debug()}>
                <Section title="Debug">
                  <details>
                    <summary>blacklist raw data</summary>
                    <Show when={blacklistData()}>
                      {(data) => (
                        <pre class="overflow-scroll">
                          {JSON.stringify(data(), undefined, 2)}
                        </pre>
                      )}
                    </Show>
                  </details>

                  <details>
                    <summary>provider raw data</summary>
                    <Show when={providerData()}>
                      {(data) => (
                        <pre class="overflow-scroll">
                          {JSON.stringify(data(), undefined, 2)}
                        </pre>
                      )}
                    </Show>
                  </details>

                  <details>
                    <summary>WHOIS raw data</summary>
                    <Show when={whoisData()}>
                      {(data) => (
                        <pre class="overflow-scroll">
                          {JSON.stringify(data(), undefined, 2)}
                        </pre>
                      )}
                    </Show>
                  </details>

                  <details>
                    <summary>certificate raw data</summary>
                    <Show when={certificateData()}>
                      {(data) => (
                        <pre class="overflow-scroll">
                          {JSON.stringify(data(), undefined, 2)}
                        </pre>
                      )}
                    </Show>
                  </details>

                  <details>
                    <summary>DNSSEC raw data</summary>
                    <Show when={dnssecData()}>
                      {(data) => (
                        <pre class="overflow-scroll">
                          {JSON.stringify(data(), undefined, 2)}
                        </pre>
                      )}
                    </Show>
                  </details>
                </Section>
              </Show>
            </div>
          </div>
        </div>
      </ErrorBoundary>
    </div>
  );
}
