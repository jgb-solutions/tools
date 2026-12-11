import { describe, expect, it } from 'bun:test'
import { COUNTRIES, countryFromLocale, searchCountries } from './countries'

describe('countries', () => {
  it('lists supported countries with flags and dial codes', () => {
    const haiti = COUNTRIES.find((c) => c.iso2 === 'HT')!
    expect(haiti.dialCode).toBe('+509')
    expect(haiti.flag).toBe('🇭🇹')
    expect(COUNTRIES.length).toBeGreaterThan(200)
  })

  it('searches by name, ISO code and dial code', () => {
    expect(searchCountries('haiti').map((c) => c.iso2)).toContain('HT')
    expect(searchCountries('ht').map((c) => c.iso2)).toContain('HT')
    expect(searchCountries('+509').map((c) => c.iso2)).toEqual(['HT'])
    expect(searchCountries('')).toBe(COUNTRIES)
  })

  it('guesses the country from browser languages', () => {
    expect(countryFromLocale(['fr-HT', 'en'])).toBe('HT')
    expect(countryFromLocale(['en-US'])).toBe('US')
    expect(countryFromLocale(['not a locale', 'fr-CA'])).toBe('CA')
    expect(countryFromLocale([])).toBeUndefined()
  })
})
