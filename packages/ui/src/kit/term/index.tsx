import i18n from "@istrust/i18n";
import { Popover } from "../popover";

// A term most readers don't know: a tap, a click or the keyboard opens what it
// means, with a link to read more. A link alone would leave the page.
export function TermDNSSEC(props: { lang: string }) {
  return (
    <Popover
      trigger={<>DNSSEC</>}
      label="DNSSEC"
      triggerClass="-m-1 cursor-help underline decoration-dotted decoration-from-font underline-offset-2 hover:bg-container-darker"
    >
      <div class="flex flex-col gap-1.5 px-2.5 py-2 text-left text-[13px] leading-snug">
        <p>
          {i18n(
            "DNSSEC signs the domain's records, so a visitor reaches the real site and not a forged copy.",
            props.lang,
          )}
        </p>
        <a
          href={i18n("https://www.dnsbelgium.be/en/secure/dnssec", props.lang)}
          target="_blank"
          class="text-primary w-fit underline-offset-2 hover:underline"
        >
          {i18n("Learn more", props.lang)}
        </a>
      </div>
    </Popover>
  );
}
