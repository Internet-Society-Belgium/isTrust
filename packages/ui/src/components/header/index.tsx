import type * as lookup from "@istrust/lookup";
import { Show } from "solid-js";
import { IconIsTrust } from "../../kit/icon";
import { Overflow } from "../../kit/overflow";
import { split_domain } from "./split";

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

// The domain the brief is about: the subdomain muted, the end shown first
// when the line is too narrow.
export function HeaderDomain(props: { names: lookup.DomainNames }) {
  const split = () => split_domain(props.names);
  return (
    <Overflow from="end">
      <h1>
        <Show when={split().subdomain}>
          {(subdomain) => <span class="text-muted/50">{subdomain()}</span>}
        </Show>
        <span>{split().effective}</span>
      </h1>
    </Overflow>
  );
}
