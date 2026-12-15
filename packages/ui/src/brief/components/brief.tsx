import { For, JSX } from "solid-js";
import { EnvContext, EvidenceBanners } from "../../evidence";
import { HeaderDomain } from "../../kit/header";
import type { BriefModel } from "../model/create";
import { sections } from "../sections";
import { SectionView } from "./section";

// All the evidence about one domain. `children` follow the sections.
export function Brief(props: { brief: BriefModel; children?: JSX.Element }) {
  return (
    <EnvContext.Provider
      value={{
        get lang() {
          return props.brief.env.lang;
        },
        get base() {
          return props.brief.env.base;
        },
      }}
    >
      <HeaderDomain
        base={props.brief.env.base}
        lang={props.brief.env.lang}
        domain={props.brief.domain()}
      />

      <EvidenceBanners found={props.brief.arrived()} />

      <div class="flex flex-col gap-1">
        <For each={sections}>
          {(section) => <SectionView brief={props.brief} section={section} />}
        </For>

        {props.children}
      </div>
    </EnvContext.Provider>
  );
}
