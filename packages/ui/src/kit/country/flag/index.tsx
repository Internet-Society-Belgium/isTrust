import { FLAGS, OTHER } from "./flags";

// A country's flag, round. The clip is CSS, so flags on one page share no id.
export function Flag(props: { code: string }) {
  return (
    <div class="flex h-4 w-4 items-center justify-center">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="1em"
        height="1em"
        viewBox="0 0 512 512"
        class="[clip-path:circle(50%)]"
        data-copyright="Icon from Circle Flags by HatScripts - https://github.com/HatScripts/circle-flags/blob/gh-pages/LICENSE.md"
        // eslint-disable-next-line solid/no-innerhtml -- generated, trusted shapes
        innerHTML={FLAGS[props.code.toUpperCase()] ?? OTHER}
      />
    </div>
  );
}
