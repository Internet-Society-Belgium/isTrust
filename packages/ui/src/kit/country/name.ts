/** The region's name in `lang`, or `code` itself when it isn't a known region. */
export function regionName(code: string, lang: string) {
  try {
    const regionNames = new Intl.DisplayNames(lang, { type: "region" });

    const name = regionNames.of(code);
    if (name === undefined) return code;

    return name;
  } catch {
    return code;
  }
}
