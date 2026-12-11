import { customList } from 'country-codes-list'
import { getCountries, type CountryCode } from 'libphonenumber-js'
import { countryFlag } from './geo-format'

/** A country the phone tools support: ISO code, "Name (+code)" label, dial code and flag. */
export type CountryOption = { iso2: CountryCode; label: string; dialCode: string; flag: string }

const SUPPORTED = new Set<CountryCode>(getCountries())

export const isSupportedCountry = (code: string | undefined): code is CountryCode => Boolean(code) && SUPPORTED.has(code as CountryCode)

/** Every country libphonenumber can validate, sorted by name. */
export const COUNTRIES: CountryOption[] = Object.entries(customList('countryCode', '{countryNameEn} (+{countryCallingCode})'))
  .filter(([iso2]) => SUPPORTED.has(iso2 as CountryCode))
  .map(([iso2, label]) => ({ iso2: iso2 as CountryCode, label, dialCode: label.match(/\+\d+/)?.[0] ?? '', flag: countryFlag(iso2) }))
  .sort((a, b) => a.label.localeCompare(b.label))

/** Match by name, ISO code, or dial code ("haiti", "ht", "+509", "509"). */
export function searchCountries(query: string): CountryOption[] {
  const q = query.trim().toLowerCase().replace(/^\+/, '')
  if (!q) return COUNTRIES
  return COUNTRIES.filter((c) => c.label.toLowerCase().includes(q) || c.iso2.toLowerCase().includes(q) || c.dialCode.slice(1).startsWith(q))
}

/** Guess the visitor's country from their browser locale, e.g. "fr-HT" -> "HT". */
export function countryFromLocale(languages: readonly string[]): CountryCode | undefined {
  for (const lang of languages) {
    try {
      const region = new Intl.Locale(lang).maximize().region
      if (isSupportedCountry(region)) return region
    } catch {
      // Ignore malformed locale tags.
    }
  }
  return undefined
}
