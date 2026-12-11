let names: Intl.DisplayNames | undefined

/** "HT" -> "Haiti". Falls back to the code if the runtime lacks region names. */
export function countryName(code: string | null): string {
  if (!code) return 'Unknown'
  try {
    names ??= new Intl.DisplayNames(['en'], { type: 'region' })
    return names.of(code) ?? code
  } catch {
    return code
  }
}

/** Regional-indicator flag emoji for a 2-letter country code. */
export function countryFlag(code: string | null): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return '🏳️'
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)))
}

/** "Haiti · OU", "United States", or "Unknown". */
export function formatLocation(country: string | null, region: string | null): string {
  if (!country) return 'Unknown'
  return region ? `${countryName(country)} · ${region}` : countryName(country)
}
