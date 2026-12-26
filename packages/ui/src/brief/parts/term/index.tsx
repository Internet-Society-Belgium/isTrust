import { IconArrowUpRight } from "@/kit/icon";
import { Tip } from "@/kit/tip";
import i18n from "@istrust/i18n";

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
            class="group mt-0.5 flex w-fit items-center gap-0.75 text-xs leading-4 text-muted"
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
      class="cursor-help rounded-sm underline decoration-dimmed decoration-dotted decoration-from-font underline-offset-2"
    >
      DNSSEC
    </Tip>
  );
}
