import i18n from "@istrust/i18n";
import * as lookup from "@istrust/lookup";
import { For, JSX, Match, Show, Suspense, Switch } from "solid-js";
import { IconAlert, IconThumbsDown, IconThumbsUp } from "../icon";
import { Source } from "../source";
import { isFirstVisitToday, registrationAge } from "./age";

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
  types?: lookup.Finding<string>[];
}) {
  return (
    <Suspense>
      <Show when={props.types}>
        {(types) => (
          <>
            <Show when={types().filter((type) => type.value === "EV")}>
              {(evCertificates) => (
                <Show when={evCertificates().length > 0}>
                  <AlertBanner type="good">
                    {i18n("Legitimacy formally verified", props.lang)}
                    <For each={evCertificates()}>
                      {(evCertificate) => (
                        <Source
                          lang={props.lang}
                          finding={evCertificate}
                          type="good"
                        />
                      )}
                    </For>
                  </AlertBanner>
                </Show>
              )}
            </Show>

            <Show when={types().filter((type) => type.value === "OV")}>
              {(ovCertificates) => (
                <Show when={ovCertificates().length > 0}>
                  <AlertBanner type="good">
                    {i18n("Organization verified", props.lang)}
                    <For each={ovCertificates()}>
                      {(ovCertificate) => (
                        <Source
                          lang={props.lang}
                          finding={ovCertificate}
                          type="good"
                        />
                      )}
                    </For>
                  </AlertBanner>
                </Show>
              )}
            </Show>

            <Show when={types().filter((type) => type.value === "IV")}>
              {(ivCertificates) => (
                <Show when={ivCertificates().length > 0}>
                  <AlertBanner type="good">
                    {i18n("Individual verified", props.lang)}
                    <For each={ivCertificates()}>
                      {(ivCertificate) => (
                        <Source
                          lang={props.lang}
                          finding={ivCertificate}
                          type="good"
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
