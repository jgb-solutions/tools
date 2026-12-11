export type MessengerId = 'whatsapp' | 'telegram' | 'signal' | 'sms' | 'viber'

/** Platforms whose chat links can carry a pre-filled message. */
export const SUPPORTS_MESSAGE: ReadonlySet<MessengerId> = new Set(['whatsapp', 'sms'])

/** Build a "start chat" link for each platform from an E.164 number (e.g. "+50934567890"). */
export function buildMessengerUrls(e164: string, message = ''): Record<MessengerId, string> {
  const digitsOnly = e164.replace('+', '')
  const text = message.trim() ? encodeURIComponent(message.trim()) : ''

  return {
    whatsapp: `https://wa.me/${digitsOnly}${text ? `?text=${text}` : ''}`,
    telegram: `https://t.me/${e164}`,
    signal: `https://signal.me/#p/${e164}`,
    // "?&body=" is the form both iOS and Android accept.
    sms: `sms:${e164}${text ? `?&body=${text}` : ''}`,
    viber: `viber://chat?number=${encodeURIComponent(e164)}`,
  }
}
