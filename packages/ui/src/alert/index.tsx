import i18n from "@istrust/i18n";
import * as lookup from "@istrust/lookup";
import { For, JSX, Match, Show, Suspense, Switch } from "solid-js";
import { IconAlert, IconThumbsDown, IconThumbsUp } from "../icon";
import { Source } from "../source";
import { isFirstVisitToday, registrationAge } from "./age";
import { CertificateBanner, certificateBanners } from "./certificate";

export function AlertBannerBlacklist(props: {
  lang: string;
  blocked?: lookup.Finding<boolean>;
}) {
  return (
    <Suspense>
      <Show when={props.blocked}>
        {(blocked) => (
          <Show when={blocked().value}>
            <AlertBanner type="bad">
              {i18n("Known to be malicious", props.lang)}
              <Source lang={props.lang} finding={blocked()} type="bad" />
            </AlertBanner>
          </Show>
        )}
      </Show>
    </Suspense>
  );
}

export function AlertBannerProvider(props: {
  lang: string;
  providers?: lookup.Finding<lookup.ProviderType>[];
}) {
  return (
    <Suspense>
      <Show when={props.providers}>
        {(providers) => (
          <>
            <Show
              when={providers().filter(
                (provider) => provider.value === "disposable_email",
              )}
            >
              {(disposableEmailProviders) => (
                <Show when={disposableEmailProviders().length > 0}>
                  <AlertBanner type="warning">
                    {i18n("Known to provide disposable email", props.lang)}
                    <For each={disposableEmailProviders()}>
                      {(disposableEmailProvider) => (
                        <Source
                          lang={props.lang}
                          finding={disposableEmailProvider}
                          type="warning"
                        />
                      )}
                    </For>
                  </AlertBanner>
                </Show>
              )}
            </Show>
            <Show
              when={providers().filter(
                (provider) => provider.value === "url_shortener",
              )}
            >
              {(urlShortenerProviders) => (
                <Show when={urlShortenerProviders().length > 0}>
                  <AlertBanner type="warning">
                    {i18n("Known to redirect to another domain", props.lang)}
                    <For each={urlShortenerProviders()}>
                      {(urlShortenerProvider) => (
                        <Source
                          lang={props.lang}
                          finding={urlShortenerProvider}
                          type="warning"
                        />
                      )}
                    </For>
                  </AlertBanner>
                </Show>
              )}
            </Show>
          </>
        )}
      </Show>
    </Suspense>
  );
}

export function AlertBannerCertificate(props: {
  lang: string;
  organizations?: lookup.OwnerFinding<string>[];
  individuals?: lookup.OwnerFinding<string>[];
}) {
  const text = (banner: CertificateBanner) => {
    switch (banner) {
      case "legitimacy-organization":
        return i18n("Legitimacy formally verified", props.lang);
      case "identity-organization":
        return i18n("Organization verified", props.lang);
      case "identity-individual":
        return i18n("Individual verified", props.lang);
    }
  };

  return (
    <Suspense>
      <For each={certificateBanners(props.organizations, props.individuals)}>
        {({ banner, findings }) => (
          <AlertBanner type="good">
            {text(banner)}
            <For each={findings}>
              {(finding) => (
                <Source lang={props.lang} finding={finding} owner type="good" />
              )}
            </For>
          </AlertBanner>
        )}
      </For>
    </Suspense>
  );
}

function AlertBanner(props: {
  type: "good" | "warning" | "bad";
  children: JSX.Element;
}) {
  return (
    <div
      data-testid="alert-banner"
      data-type={props.type}
      class="mb-2 flex items-center justify-center"
    >
      <Switch>
        <Match when={props.type === "good"}>
          <div class="bg-good/10 border-good/25 text-good rounded-lg border px-2.5 py-1.5">
            <div class="flex items-center justify-center gap-0.5">
              <div class="p-1">
                <IconThumbsUp />
              </div>

              {props.children}
            </div>
          </div>
        </Match>
        <Match when={props.type === "warning"}>
          <div class="bg-warning/10 border-warning/25 text-warning rounded-lg border px-2.5 py-1.5">
            <div class="flex items-center justify-center gap-0.5">
              <div class="p-1">
                <IconAlert />
              </div>

              {props.children}
            </div>
          </div>
        </Match>
        <Match when={props.type === "bad"}>
          <div class="bg-bad/10 border-bad/25 text-bad rounded-lg border px-2.5 py-1.5">
            <div class="flex items-center justify-center gap-0.5">
              <div class="p-1">
                <IconThumbsDown />
              </div>

              {props.children}
            </div>
          </div>
        </Match>
      </Switch>
    </div>
  );
}

// An Owner name, with the inline alert of its first label: `privacy` before
// `proxy`.
export function AlertOwnerName(props: {
  lang: string;
  finding: lookup.Finding<string>;
}) {
  const labelled = (id: lookup.LabelId) =>
    props.finding.labels?.some((label) => label.id === id) === true;

  return (
    <Switch>
      <Match when={labelled("privacy")}>
        <AlertWhoisPrivacyOrganization lang={props.lang}>
          {props.finding.value}
        </AlertWhoisPrivacyOrganization>
      </Match>
      <Match when={labelled("proxy")}>
        <AlertWhoisProxy lang={props.lang}>
          {props.finding.value}
        </AlertWhoisProxy>
      </Match>
      <Match when={true}>{props.finding.value}</Match>
    </Switch>
  );
}

export function AlertWhoisPrivacyOrganization(props: {
  lang: string;
  children: JSX.Element;
}) {
  return (
    <div
      class="text-warning"
      title={i18n("Organization name should always be public", props.lang)}
    >
      {props.children}
    </div>
  );
}

export function AlertWhoisProxy(props: {
  lang: string;
  children: JSX.Element;
}) {
  return (
    <div
      class="text-warning"
      title={i18n("Used to mask the real owner", props.lang)}
    >
      {props.children}
    </div>
  );
}

export function AlertRegistration(props: {
  lang: string;
  date: string;
  children: JSX.Element;
}) {
  const age = () => registrationAge(props.date, new Date());

  return (
    <Switch>
      <Match when={age() === "bad"}>
        <div
          class="text-bad"
          title={i18n("Registered less than 6 months ago", props.lang)}
        >
          {props.children}
        </div>
      </Match>
      <Match when={age() === "warning"}>
        <div
          class="text-warning"
          title={i18n("Registered less than 1 year ago", props.lang)}
        >
          {props.children}
        </div>
      </Match>
      <Match when={true}>{props.children}</Match>
    </Switch>
  );
}

export function AlertFirstVisit(props: {
  lang: string;
  firstVisit?: string;
  children: JSX.Element;
}) {
  const today = new Date();

  return (
    <Switch>
      <Match when={props.firstVisit === undefined}>
        <div class="text-warning">{i18n("Never visited", props.lang)}</div>
      </Match>
      <Match when={isFirstVisitToday(props.firstVisit, today)}>
        <div
          class="text-warning"
          title={i18n("First visited less than 1 day ago", props.lang)}
        >
          {props.children}
        </div>
      </Match>
      <Match when={true}>{props.children}</Match>
    </Switch>
  );
}

export function AlertVisitFrequency(props: {
  lang: string;
  firstVisit?: string;
  children: JSX.Element;
}) {
  const today = new Date();

  return (
    <Switch>
      <Match when={isFirstVisitToday(props.firstVisit, today)}>
        <div title={i18n("First visited less than 1 day ago", props.lang)}>
          {i18n("Not enough history", props.lang)}
        </div>
      </Match>
      <Match when={true}>{props.children}</Match>
    </Switch>
  );
}
