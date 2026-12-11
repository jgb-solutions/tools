import { parsePhoneNumberFromString } from 'libphonenumber-js'

/**
 * A full international phone number in E.164 (+15551234567), or null when it isn't a valid one.
 * Kept apart from qr-payloads so pages can load the phone-number data (libphonenumber-js) only
 * when they need it.
 */
export function toE164(phone: string | undefined): string | null {
  const parsed = phone ? parsePhoneNumberFromString(phone.trim()) : undefined
  return parsed?.isValid() ? parsed.number : null
}
