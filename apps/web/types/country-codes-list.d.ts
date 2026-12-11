declare module 'country-codes-list' {
  /**
   * Runtime module does not export an enum; keep this as a string-literal union
   * so callers can pass plain strings without needing a runtime import.
   */
  export type CountryProperty =
    | 'countryNameEn'
    | 'countryNameLocal'
    | 'countryCode'
    | 'currencyCode'
    | 'currencyNameEn'
    | 'tinType'
    | 'tinName'
    | 'officialLanguageCode'
    | 'officialLanguageNameEn'
    | 'officialLanguageNameLocal'
    | 'countryCallingCode'
    | 'region'
    | 'flag'

  type CountryData = {
    countryNameEn: string
    countryNameLocal: string
    countryCode: string
    currencyCode: string
    currencyNameEn: string
    tinType: string
    tinName: string
    officialLanguageCode: string
    officialLanguageNameEn: string
    officialLanguageNameLocal: string
    countryCallingCode: string
    region: string
    flag: string
  }

  type Filter<T> = (element: T, index: number, array: T[]) => T[]

  type CustomArraySettings = {
    sortDataBy?: CountryProperty
    sortBy?: unknown
    filter?: Filter<CountryData>
  }

  export function all(): CountryData[]

  export function filter(countryProperty: CountryProperty, value: string): CountryData[]

  export function findOne(countryProperty: CountryProperty, value: string): CountryData

  export function customArray(fields?: { name?: string; value?: string }, settings?: CustomArraySettings): string[]

  export function customList(key?: CountryProperty, label?: string, settings?: CustomArraySettings): Record<string, string>
}
