import i18n from "@istrust/i18n";

// One line for the roles a country has: office, incorporation, or both.
export function role_line(roles: string[] | undefined, lang: string) {
  const hasOffice = roles?.includes("office") === true;
  const hasIncorporated = roles?.includes("incorporated") === true;
  if (hasOffice && hasIncorporated)
    return i18n("Has an office and is incorporated in this country", lang);
  if (hasOffice) return i18n("Has an office in this country", lang);
  if (hasIncorporated) return i18n("Is incorporated in this country", lang);
  return undefined;
}
