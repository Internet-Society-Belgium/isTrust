import i18n from "@istrust/i18n";
import { IconArrowUpRight } from "../../kit/icon";
import { Tip } from "../../kit/tip";

// A term most readers don't know: its tip says what it means, with a link to
// read more. Marked with a dotted underline: a word is not expected to react.
export function TermDNSSEC(props: { lang: string }) {
  return (
    <Tip
      content={
        <>
          {i18n(
            "A security layer that stops attackers from redirecting you to a fake site",
            props.lang,
          )}
          <a
            href={i18n(
              "https://www.dnsbelgium.be/en/secure/dnssec",
              props.lang,
            )}
            target="_blank"
            class="group text-muted mt-0.5 flex w-fit items-center gap-0.75 text-xs leading-4"
          >
            <span class="underline-offset-2 group-hover:underline">
              {i18n("Learn more", props.lang)}
            </span>
            <span class="flex-none text-[9px]">
              <IconArrowUpRight />
            </span>
          </a>
        </>
      }
      kind="toggletip"
      class="decoration-dimmed cursor-help rounded-sm underline decoration-dotted decoration-from-font underline-offset-2"
    >
      DNSSEC
    </Tip>
  );
}
