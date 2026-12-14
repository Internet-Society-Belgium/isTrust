// https://github.com/PeculiarVentures/x509#%EF%B8%8F-reflect-polyfill-required
import "reflect-metadata";
import i18n from "@istrust/i18n";
import * as lookup from "@istrust/lookup";
import { AlertBanners, AlertRow } from "@istrust/ui/alert/index";
import { Country } from "@istrust/ui/country/index";
import { DateFrequency, DatePastPeriod } from "@istrust/ui/date/index";
import { FooterWebsiteAvailability } from "@istrust/ui/footer/index";
import { HeaderDomain, HeaderLogo } from "@istrust/ui/header/index";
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
import {
  Section,
  SectionItem,
  SectionItemNotAvailable,
} from "@istrust/ui/section/index";
import { Source } from "@istrust/ui/source/index";
import { TermDNSSEC } from "@istrust/ui/term/index";
import { browser } from "#imports";
import {
  createResource,
  createSignal,
  ErrorBoundary,
  Match,
  onMount,
  Show,
  Suspense,
  Switch,
} from "solid-js";
import * as history from "./history";

async function get_tab() {
  const tabs = await browser.tabs.query({
    active: true,
    currentWindow: true,
  });

  return tabs.at(0);
}

export async function get_active_tab() {
  let tab = await get_tab();

  while (tab === undefined) {
    tab = await get_tab();
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return tab;
}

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

const env: lookup.Env = { cache, canBypassCORS: true };

// Runs a check on the domain name its scope asks for.
function run(
  check: lookup.Check<unknown>,
  domain: { absolute: string; effective: string },
) {
  return check.run(domain[check.scope], env);
}

export function App() {
  const [searchQuery, setSearchQuery] = createSignal<string>();

  const [mode, setMode] = createSignal<"attached" | "detached">();
  const [os, setOs] = createSignal<string>();
  const [lang, setLang] = createSignal<string>("en");
  const [debug, setDebug] = createSignal<boolean>(false);

  const base = "https://istrust.org/";

  onMount(() => {
    setLang(navigator.language);

    const urlSearchParams = new URLSearchParams(window.location.search);

    const paramQuery = urlSearchParams.get("q");
    if (paramQuery !== null) {
      setMode("detached");
      setSearchQuery(paramQuery);

      if (urlSearchParams.get("debug") !== null) {
        setDebug(true);
      }
    } else {
      get_active_tab()
        .then((tab) => {
          if (tab.url !== undefined) {
            setMode("attached");
            try {
              setSearchQuery(new URL(tab.url).hostname);
            } catch {
              setSearchQuery(tab.url);
            }
          }
        })
        .catch(console.error);
    }

    browser.runtime
      .getPlatformInfo()
      .then(({ os }) => {
        setOs(os);
      })
      .catch(() => {});
  });

  const [domain] = createResource(searchQuery, async (query) => {
    return await lookup.get_domain(query, cache);
  });

  const [blacklistData] = createResource(
    () => (domain.state === "ready" ? domain() : undefined),
    async (domain) => {
      return await run(lookup.CHECKS.blacklist, domain);
    },
  );

  const [providerData] = createResource(
    () => (domain.state === "ready" ? domain() : undefined),
    async (domain) => {
      return await run(lookup.CHECKS.provider, domain);
    },
  );

  const [whoisData] = createResource(
    () => (domain.state === "ready" ? domain() : undefined),
    async (domain) => {
      return await run(lookup.CHECKS.whois, domain);
    },
  );

  const [certificateData] = createResource(
    () => (domain.state === "ready" ? domain() : undefined),
    async (domain) => {
      return await run(lookup.CHECKS.certificate, domain);
    },
  );

  const [dnssecData] = createResource(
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

  const [historyData] = createResource(
    () => (domain.state === "ready" ? domain() : undefined),
    async (domain) => {
      return await run(history.history, domain);
    },
  );

  return (
    <div
      class={
        mode() === "detached" ||
        (import.meta.env.BROWSER === "firefox" && os() === "android") ||
        import.meta.env.BROWSER === "safari-ios"
          ? "bg-background flex min-h-screen flex-col items-center justify-center gap-4"
          : undefined
      }
    >
      {mode() === "detached" ||
      (import.meta.env.BROWSER === "firefox" && os() === "android") ? (
        <HeaderLogo />
      ) : (
        <></>
      )}

      <div
        class={`${mode() === "detached" || (import.meta.env.BROWSER === "firefox" && os() === "android") || import.meta.env.BROWSER === "safari-ios" ? "ring-border rounded-lg ring-1" + " " : ""}bg-container xs:w-sm flex w-xs flex-col p-4`}
      >
        <div class="relative flex flex-col">
          <ErrorBoundary
            fallback={(error: Error) => (
              <Issue base={base} lang={lang()} error={error} />
            )}
          >
            <HeaderDomain base={base} lang={lang()} domain={domain()} />

            <AlertBanners lang={lang()} found={blacklistData()} />

            <AlertBanners lang={lang()} found={providerData()} />

            <AlertBanners lang={lang()} found={certificateData()} />

            <div class="flex flex-col gap-1">
              <Section title={i18n("Owner", lang())}>
                <SectionItem
                  testid="individual"
                  base={base}
                  lang={lang()}
                  title={i18n("Individual name", lang())}
                  description={<>{i18n("Individual name", lang())}</>}
                  prefix={<IconUser />}
                  findings={owner(lookup.OWNER.individual)}
                  suffix={(individual) => (
                    <Source lang={lang()} finding={individual} owner />
                  )}
                >
                  {(individual, index) => (
                    <ListAdditionalItem index={index}>
                      <AlertRow
                        lang={lang()}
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
                  base={base}
                  lang={lang()}
                  title={i18n("Organization name", lang())}
                  description={<>{i18n("Organization name", lang())}</>}
                  prefix={<IconBriefcase />}
                  findings={owner(lookup.OWNER.organization)}
                  suffix={(organization) => (
                    <Source lang={lang()} finding={organization} owner />
                  )}
                >
                  {(organization, index) => (
                    <ListAdditionalItem index={index}>
                      <AlertRow
                        lang={lang()}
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
                  base={base}
                  lang={lang()}
                  title={i18n("Country of residence", lang())}
                  description={<>{i18n("Country of residence", lang())}</>}
                  prefix={<IconMapPin />}
                  findings={owner(lookup.OWNER.country)}
                  suffix={(country) => (
                    <Source lang={lang()} finding={country} owner />
                  )}
                >
                  {(country, index) => (
                    <ListAdditionalItem index={index}>
                      <Country
                        lang={lang()}
                        value={country.value}
                        type="text"
                      />
                    </ListAdditionalItem>
                  )}
                </SectionItem>
              </Section>

              <Section title={i18n("Domain", lang())}>
                <SectionItem
                  testid="registration"
                  base={base}
                  lang={lang()}
                  title={i18n("Registration", lang())}
                  description={<>{i18n("Registration", lang())}</>}
                  prefix={<IconCalendar1 />}
                  findings={whoisData()?.get(
                    lookup.CHECKS.whois.keys.registration,
                  )}
                  suffix={(registration) => (
                    <Source lang={lang()} finding={registration} />
                  )}
                >
                  {(registration, index) => (
                    <AlertRow
                      lang={lang()}
                      found={whoisData()}
                      k={lookup.CHECKS.whois.keys.registration}
                      value={registration.value}
                    >
                      <Switch>
                        <Match when={index === 0}>
                          {i18n("Registered", lang())}{" "}
                          <DatePastPeriod
                            lang={lang()}
                            date={registration.value}
                          />
                        </Match>
                        <Match when={true}>
                          {i18n("and", lang())}{" "}
                          <DatePastPeriod
                            lang={lang()}
                            date={registration.value}
                          />
                        </Match>
                      </Switch>
                    </AlertRow>
                  )}
                </SectionItem>

                <SectionItem
                  testid="dnssec"
                  base={base}
                  lang={lang()}
                  title={`${i18n("Protection with", lang())} DNSSEC`}
                  description={
                    <>
                      {i18n("Protection with", lang())}{" "}
                      <TermDNSSEC lang={lang()} />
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
                  suffix={(valid) => <Source lang={lang()} finding={valid} />}
                >
                  {(valid) => (
                    <Switch>
                      <Match when={valid.value}>
                        {i18n("Protected with", lang())}{" "}
                        <TermDNSSEC lang={lang()} />
                      </Match>
                      <Match when={!valid.value}>
                        {i18n("Not protected with", lang())}{" "}
                        <TermDNSSEC lang={lang()} />
                      </Match>
                    </Switch>
                  )}
                </SectionItem>
              </Section>

              <Switch>
                <Match
                  when={
                    import.meta.env.BROWSER === "safari-macos" ||
                    import.meta.env.BROWSER === "safari-ios"
                  }
                >
                  <Section
                    title={i18n("Visit", lang())}
                    suffix={
                      <IssueLink href={`${base}#_get`}>
                        {i18n("Not available in Safari", lang())}
                      </IssueLink>
                    }
                  >
                    <SectionItemNotAvailable
                      testid="first-visit"
                      title={i18n("First visit", lang())}
                      prefix={<IconCalendar1 />}
                    />

                    <SectionItemNotAvailable
                      testid="visit-frequency"
                      title={i18n("Frequency of visits", lang())}
                      prefix={<IconCalendarCheck />}
                    />
                  </Section>
                </Match>
                <Match
                  when={
                    import.meta.env.BROWSER === "firefox" && os() === "android"
                  }
                >
                  <Section
                    title={i18n("Visit", lang())}
                    suffix={
                      <IssueLink href={`${base}#_get`}>
                        {i18n("Not available in Firefox on Android", lang())}
                      </IssueLink>
                    }
                  >
                    <SectionItemNotAvailable
                      testid="first-visit"
                      title={i18n("First visit", lang())}
                      prefix={<IconCalendar1 />}
                    />

                    <SectionItemNotAvailable
                      testid="visit-frequency"
                      title={i18n("Frequency of visits", lang())}
                      prefix={<IconCalendarCheck />}
                    />
                  </Section>
                </Match>
                <Match when={true}>
                  <Section title={i18n("Visit", lang())}>
                    <SectionItem
                      testid="first-visit"
                      base={base}
                      lang={lang()}
                      title={i18n("First visit", lang())}
                      description={<>{i18n("First visit", lang())}</>}
                      prefix={<IconCalendar1 />}
                      findings={historyData()
                        ?.get(lookup.HISTORY.history)
                        .at(0)}
                      suffix={(visits) => (
                        <Source lang={lang()} finding={visits} />
                      )}
                    >
                      {(visits, index) => (
                        <AlertRow
                          lang={lang()}
                          found={historyData()}
                          k={lookup.HISTORY.history}
                          value={visits.value}
                          only={["domain.first-visit"]}
                        >
                          <Show when={visits.value.at(0)}>
                            {(firstVisit) => (
                              <Switch>
                                <Match when={index === 0}>
                                  {i18n("First visited", lang())}{" "}
                                  <DatePastPeriod
                                    lang={lang()}
                                    date={firstVisit()}
                                  />
                                </Match>
                                <Match when={true}>
                                  {i18n("and", lang())}{" "}
                                  <DatePastPeriod
                                    lang={lang()}
                                    date={firstVisit()}
                                  />
                                </Match>
                              </Switch>
                            )}
                          </Show>
                        </AlertRow>
                      )}
                    </SectionItem>

                    <SectionItem
                      testid="visit-frequency"
                      base={base}
                      lang={lang()}
                      title={i18n("Frequency of visits", lang())}
                      description={<>{i18n("Frequency of visits", lang())}</>}
                      prefix={<IconCalendarCheck />}
                      findings={historyData()
                        ?.get(lookup.HISTORY.history)
                        .at(0)}
                      suffix={(visits) => (
                        <Source lang={lang()} finding={visits} />
                      )}
                    >
                      {(visits, index) => (
                        <AlertRow
                          lang={lang()}
                          found={historyData()}
                          k={lookup.HISTORY.history}
                          value={visits.value}
                          only={["domain.not-enough-history"]}
                        >
                          <Switch>
                            <Match when={index === 0}>
                              {i18n("Visited", lang())}{" "}
                              <DateFrequency
                                lang={lang()}
                                dates={visits.value}
                              />
                            </Match>
                            <Match when={true}>
                              {i18n("and", lang())}{" "}
                              <DateFrequency
                                lang={lang()}
                                dates={visits.value}
                              />
                            </Match>
                          </Switch>
                        </AlertRow>
                      )}
                    </SectionItem>
                  </Section>
                </Match>
              </Switch>

              <FooterWebsiteAvailability
                base={base}
                lang={lang()}
                query={searchQuery()}
              />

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

                  <details>
                    <summary>history raw data</summary>
                    <Show when={historyData()}>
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
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}
