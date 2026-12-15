import i18n from "@istrust/i18n";
import { useContext } from "solid-js";
import { EnvContext, EvidenceRow } from "../evidence";
import { Country } from "../kit/country";
import { IconBriefcase, IconMapPin, IconUser } from "../kit/icon";
import { ListAdditionalItem } from "../kit/list";
import type { Brief } from "./create";
import { Section, SectionItem } from "./section";
import { views } from "./views";

export function Owner(props: { brief: Brief }) {
  const env = useContext(EnvContext);

  return (
    <Section title={i18n("Owner", env.lang)}>
      <SectionItem
        testid="individual"
        brief={props.brief}
        shows={views.owner.individual}
        title={i18n("Individual name", env.lang)}
        prefix={<IconUser />}
      >
        {(individual, index) => (
          <ListAdditionalItem index={index}>
            <EvidenceRow
              finding={individual}
              rules={["owner.proxy-individual"]}
            >
              {individual.value}
            </EvidenceRow>
          </ListAdditionalItem>
        )}
      </SectionItem>

      <SectionItem
        testid="organization"
        brief={props.brief}
        shows={views.owner.organization}
        title={i18n("Organization name", env.lang)}
        prefix={<IconBriefcase />}
      >
        {(organization, index) => (
          <ListAdditionalItem index={index}>
            <EvidenceRow
              finding={organization}
              rules={["owner.privacy-organization", "owner.proxy-organization"]}
            >
              {organization.value}
            </EvidenceRow>
          </ListAdditionalItem>
        )}
      </SectionItem>

      <SectionItem
        testid="country"
        brief={props.brief}
        shows={views.owner.country}
        title={i18n("Country of residence", env.lang)}
        prefix={<IconMapPin />}
      >
        {(country, index) => (
          <ListAdditionalItem index={index}>
            <Country lang={env.lang} value={country.value} type="text" />
          </ListAdditionalItem>
        )}
      </SectionItem>
    </Section>
  );
}
