import i18n from "@istrust/i18n";
import type * as lookup from "@istrust/lookup";
import { ErrorBoundary, Show, Suspense } from "solid-js";
import { IconIsTrust, IconOctagonAlert } from "../../kit/icon";
import { Overflow } from "../../kit/overflow";
import { Spinner } from "../../kit/spinner";
import { Issue, issue_view, type App } from "../issue";

export function HeaderLogo() {
  return (
    <div class="my-4 flex items-center justify-center">
      <div class="flex items-center gap-1">
        <IconIsTrust size="md" />
        <h1 class="text-xl font-bold tracking-tight">isTrust</h1>
      </div>
    </div>
  );
}

export function HeaderDomain(props: {
  app: App;
  lang: string;
  domain?: lookup.DomainNames;
}) {
  return (
    <div
      data-testid="header-domain"
      class="relative mb-2 flex min-h-7 items-center justify-center text-xl"
    >
      <ErrorBoundary
        fallback={(error: Error) => {
          console.error(error);
          const view = issue_view(error, { lang: props.lang, app: props.app });
          // The user's own mistake stays in the header's place, in red.
          return view.kind === "message" ? (
            <div class="text-negative flex items-center gap-2">
              <IconOctagonAlert />
              <p>{view.text}</p>
            </div>
          ) : (
            <Issue app={props.app} lang={props.lang} error={error} />
          );
        }}
      >
        <Suspense
          fallback={
            <div class="flex items-center gap-0.5">
              <p class="text-muted">{i18n("Configuring", props.lang)}</p>
              <div class="p-1">
                <Spinner />
              </div>
            </div>
          }
        >
          <Show
            when={props.domain}
            fallback={
              <p class="text-muted">{i18n("Domain name", props.lang)}</p>
            }
          >
            {(domain) => (
              <Overflow from="end">
                <h1>
                  <Show
                    when={domain().absolute.replace(
                      new RegExp(`${domain().effective}$`),
                      "",
                    )}
                  >
                    {(subdomain) => (
                      <span class="text-muted/50">{subdomain()}</span>
                    )}
                  </Show>
                  <span>{domain().effective}</span>
                </h1>
              </Overflow>
            )}
          </Show>
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
