/**
 * The kinds of QR code the generator makes. Kept separate from qr-payloads (which needs the phone
 * library) so the web route's search-param check stays out of the main bundle.
 */
export const QR_TYPES = ['url', 'text', 'wifi', 'whatsapp', 'email', 'phone', 'contact'] as const
export type QrType = (typeof QR_TYPES)[number]
