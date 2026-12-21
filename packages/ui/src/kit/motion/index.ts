import { onMount } from "solid-js";

// True once the component is on screen: what appears after that arrives, what
// is there from the start just shows. A plain variable, read once as each
// element is made: a CSS animation runs when its element is inserted.
export function after_mount() {
  let mounted = false;
  onMount(() => {
    mounted = true;
  });
  return () => mounted;
}
