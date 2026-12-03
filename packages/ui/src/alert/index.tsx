import * as core from "@istrust/core";
import i18n from "@istrust/i18n";
import { For, JSX, Match, Show, Suspense, Switch } from "solid-js";
import { IconAlert, IconThumbsDown, IconThumbsUp } from "../icon";
import { Source } from "../source";

export function AlertBannerBlacklist(props: {
  lang: string;
  blocked?: core.Finding<boolean>;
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

export function AlertBannerPlatform(props: {
  lang: string;
  platforms?: core.Finding<core.Platform>[];
}) {
  return (
    <Suspense>
      <Show when={props.platforms}>
        {(platforms) => (
          <>
            <Show
              when={platforms().filter(
                (platform) => platform.value === "disposable_email",
              )}
            >
              {(disposableEmailPlatforms) => (
                <Show when={disposableEmailPlatforms().length > 0}>
                  <AlertBanner type="warning">
                    {i18n("Known to provide disposable email", props.lang)}
                    <For each={disposableEmailPlatforms()}>
                      {(disposableEmailPlatform) => (
                        <Source
                          lang={props.lang}
                          finding={disposableEmailPlatform}
                          type="warning"
                        />
                      )}
                    </For>
                  </AlertBanner>
                </Show>
              )}
            </Show>
            <Show
              when={platforms().filter(
                (platform) => platform.value === "url_shortener",
              )}
            >
              {(urlShortenerPlatforms) => (
                <Show when={urlShortenerPlatforms().length > 0}>
                  <AlertBanner type="warning">
                    {i18n("Known to redirect to another domain", props.lang)}
                    <For each={urlShortenerPlatforms()}>
                      {(urlShortenerPlatform) => (
                        <Source
                          lang={props.lang}
                          finding={urlShortenerPlatform}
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

// The revocations of one reason, the latest first, undated last.
function revocations_for(
  revocations: core.Finding<core.Revocation>[],
  reason: core.Revocation["reason"],
) {
  return revocations
    .filter(({ value }) => value.reason === reason)
    .sort((a, b) => (b.value.date ?? "").localeCompare(a.value.date ?? ""));
}

export function AlertBannerCertificate(props: {
  lang: string;
  types?: core.Finding<string>[];
  revocations?: core.Finding<core.Revocation>[];
}) {
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString(props.lang, { timeZone: "UTC" });

  return (
    <Suspense>
      <Show when={props.revocations}>
        {(revocations) => (
          // The revocation reasons the thesis lists as alerts: the others
          // (superseded, cessationOfOperation...) are routine.
          <For
            each={[
              // Certspotter may not say when a certificate was revoked.
              {
                reason: "keyCompromise" as const,
                text: (iso?: string) =>
                  iso === undefined
                    ? i18n(
                        "Certificate revoked after a security incident",
                        props.lang,
                      )
                    : i18n(
                        "Certificate revoked after a security incident on #",
                        props.lang,
                        [date(iso)],
                      ),
              },
              {
                reason: "privilegeWithdrawn" as const,
                text: (iso?: string) =>
                  iso === undefined
                    ? i18n("Certificate revoked for an infraction", props.lang)
                    : i18n(
                        "Certificate revoked for an infraction on #",
                        props.lang,
                        [date(iso)],
                      ),
              },
            ]}
          >
            {(banner) => (
              <Show when={revocations_for(revocations(), banner.reason)}>
                {(matches) => (
                  <Show when={matches()[0]}>
                    {(latest) => (
                      <AlertBanner type="warning">
                        {banner.text(latest().value.date)}
                        <For each={matches()}>
                          {(revocation) => (
                            <Source
                              lang={props.lang}
                              finding={revocation}
                              type="warning"
                            />
                          )}
                        </For>
                      </AlertBanner>
                    )}
                  </Show>
                )}
              </Show>
            )}
          </For>
        )}
      </Show>
      <Show when={props.types}>
        {(types) => (
          <>
            <For
              each={[
                {
                  value: "EV",
                  text: i18n("Legitimacy formally verified", props.lang),
                },
                {
                  value: "OV",
                  text: i18n("Organization verified", props.lang),
                },
                { value: "IV", text: i18n("Individual verified", props.lang) },
              ]}
            >
              {(banner) => (
                <Show
                  when={types().filter((type) => type.value === banner.value)}
                >
                  {(certificates) => (
                    <Show when={certificates().length > 0}>
                      <AlertBanner type="good">
                        {banner.text}
                        <For each={certificates()}>
                          {(certificate) => (
                            <Source
                              lang={props.lang}
                              finding={certificate}
                              type="good"
                            />
                          )}
                        </For>
                      </AlertBanner>
                    </Show>
                  )}
                </Show>
              )}
            </For>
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
  const previousYear = new Date().setFullYear(new Date().getFullYear() - 1);
  const previousSixMonth = new Date().setMonth(new Date().getMonth() - 6);

  return (
    <Switch>
      <Match when={new Date(props.date).getTime() > previousSixMonth}>
        <div
          class="text-bad"
          title={i18n("Registered less than 6 months ago", props.lang)}
        >
          {props.children}
        </div>
      </Match>
      <Match when={new Date(props.date).getTime() > previousYear}>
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
      <Match
        when={
          props.firstVisit === undefined ||
          new Date(props.firstVisit).toDateString() === today.toDateString()
        }
      >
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
      <Match
        when={
          props.firstVisit === undefined ||
          new Date(props.firstVisit).toDateString() === today.toDateString()
        }
      >
        <div title={i18n("First visited less than 1 day ago", props.lang)}>
          {i18n("Not enough history", props.lang)}
        </div>
      </Match>
      <Match when={true}>{props.children}</Match>
    </Switch>
  );
}
