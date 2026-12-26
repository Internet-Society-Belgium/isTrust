import {
  EnvContext,
  EvidenceBanners,
  type EvidenceEnv,
} from "@/brief/evidence";
import type { BriefModel } from "@/brief/model/create";
import { DomainSlot } from "@/brief/state";
import { HeaderDomain } from "@/shell/header";
import { For, JSX, Show } from "solid-js";
import { SectionView } from "./section";

function evidence_env(brief: BriefModel): EvidenceEnv {
  return {
    get lang() {
      return brief.env.lang;
    },
    get app() {
      return brief.env.app;
    },
    context: brief.context,
  };
}

export function Brief(props: { brief: BriefModel; children?: JSX.Element }) {
  return (
    // Its getters stay reactive: reading it once is enough.
    // eslint-disable-next-line solid/reactivity
    <EnvContext.Provider value={evidence_env(props.brief)}>
      {/* The box a failure covers (Issue), not the whole card. */}
      <div
        data-testid="header-domain"
        class="relative mb-2 flex min-h-7 items-center justify-center text-xl"
      >
        <DomainSlot
          app={props.brief.env.app}
          lang={props.brief.env.lang}
          state={props.brief.domain_state()}
        >
          <Show when={props.brief.names()}>
            {(names) => <HeaderDomain names={names()} />}
          </Show>
        </DomainSlot>
      </div>

      <EvidenceBanners found={props.brief.arrived()} />

      <div class="flex flex-col gap-1">
        <For each={props.brief.sections}>
          {(section) => <SectionView brief={props.brief} section={section} />}
        </For>

        {props.children}
      </div>
    </EnvContext.Provider>
  );
}
