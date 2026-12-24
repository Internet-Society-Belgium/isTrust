import { Match, Switch } from "solid-js";
import { Tip } from "../tip";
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
        <Tip trigger={<Flag code={props.value} />} tap focusable>
          {regionName(props.value, props.lang)}
        </Tip>
      </Match>
    </Switch>
  );
}
