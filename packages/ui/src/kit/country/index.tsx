import { Tip } from "@/kit/tip";
import { Match, Switch } from "solid-js";
import { Flag } from "./flag";
import { regionName } from "./name";

export function Country(props: {
  lang: string;
  type: "text" | "icon";
  value: string;
}) {
  return (
    <Switch>
      <Match when={props.type === "text"}>
        <span>{regionName(props.value, props.lang)}</span>
      </Match>
      <Match when={props.type === "icon"}>
        <Tip
          content={regionName(props.value, props.lang)}
          kind="label"
          focusable
        >
          <Flag code={props.value} />
        </Tip>
      </Match>
    </Switch>
  );
}
