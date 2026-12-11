/**
 * Admin chart colours. Categorical steps are the dataviz reference palette's dark slots, validated
 * against the slate-900 surface (all checks pass; worst adjacent CVD ΔE 8.4). Each entity keeps its
 * colour everywhere, so a tool or platform never changes colour between charts.
 */
export const TOOL_COLORS: Record<string, string> = {
  text: '#d95926',
  'is-it-down': '#199e70',
  qr: '#9085e9',
  youtube: '#e66767',
  password: '#008300',
  ip: '#3987e5',
  image: '#d55181',
  'link-preview': '#c98500',
  'word-counter': '#8ab800',
  proofreader: '#14a3a3',
}

/** Fixed order = palette slots 1–5. */
export const PLATFORM_SERIES = [
  { key: 'whatsapp', label: 'WhatsApp', color: '#3987e5' },
  { key: 'telegram', label: 'Telegram', color: '#d95926' },
  { key: 'signal', label: 'Signal', color: '#199e70' },
  { key: 'sms', label: 'SMS', color: '#c98500' },
  { key: 'viber', label: 'Viber', color: '#d55181' },
] as const

/**
 * Reserved status colours (never used for ordinary series). Always shown with an icon + label,
 * never colour alone.
 */
export const STATUS_SERIES = [
  { key: 'up', label: 'Up', color: '#0ca30c', icon: '●' },
  { key: 'down', label: 'Down (5xx)', color: '#fab219', icon: '▲' },
  { key: 'unreachable', label: 'Unreachable', color: '#d03b3b', icon: '✕' },
] as const

/** QR content types — fixed order = palette slots 1–7 (validated: worst adjacent CVD ΔE 8.4). */
export const QR_TYPE_SERIES = [
  { key: 'url', label: 'Link', color: '#3987e5' },
  { key: 'text', label: 'Text', color: '#d95926' },
  { key: 'wifi', label: 'Wi-Fi', color: '#199e70' },
  { key: 'whatsapp', label: 'WhatsApp', color: '#c98500' },
  { key: 'email', label: 'Email', color: '#d55181' },
  { key: 'phone', label: 'Phone', color: '#008300' },
  { key: 'contact', label: 'Contact', color: '#9085e9' },
] as const

/** YouTube thumbnail sizes — fixed order = palette slots 1–5 (validated). */
export const YT_SIZE_SERIES = [
  { key: 'maxresdefault', label: 'Full HD', color: '#3987e5' },
  { key: 'sddefault', label: 'Standard', color: '#d95926' },
  { key: 'hqdefault', label: 'High', color: '#199e70' },
  { key: 'mqdefault', label: 'Medium', color: '#c98500' },
  { key: 'default', label: 'Small', color: '#d55181' },
] as const

/** Single-series accent (sparklines, bar lists, response-time line). */
export const ACCENT = '#3987e5'

/** Password tool modes — palette slots 1–2. */
export const PASSWORD_MODE_SERIES = [
  { key: 'password', label: 'Password', color: '#3987e5' },
  { key: 'passphrase', label: 'Passphrase', color: '#d95926' },
] as const

/** Image compressor output formats — palette slots 1–3. */
export const IMAGE_FORMAT_SERIES = [
  { key: 'webp', label: 'WebP', color: '#3987e5' },
  { key: 'jpeg', label: 'JPEG', color: '#d95926' },
  { key: 'png', label: 'PNG', color: '#199e70' },
] as const

/** Link preview verdicts are states, so they use the reserved status colours (with icon + label). */
export const PREVIEW_VERDICT_SERIES = [
  { key: 'ok', label: 'Looks great', color: '#0ca30c', icon: '●' },
  { key: 'warnings', label: 'Warnings', color: '#fab219', icon: '▲' },
  { key: 'error', label: 'Needs fixing', color: '#d03b3b', icon: '✕' },
] as const

/** Word counter: texts copied per day. */
export const WORD_COPY_SERIES = [{ key: 'copy', label: 'Copied', color: '#3987e5' }] as const

/** Single-series daily count (e.g. IP lookups). */
export const LOOKUP_SERIES = [{ key: 'lookup', label: 'Lookups', color: '#3987e5' }] as const

/** Proofreader fixes by issue group — palette slots 1–4. */
export const PROOF_GROUP_SERIES = [
  { key: 'spelling', label: 'Spelling', color: '#3987e5' },
  { key: 'grammar', label: 'Grammar', color: '#d95926' },
  { key: 'punctuation', label: 'Punctuation', color: '#199e70' },
  { key: 'style', label: 'Style', color: '#c98500' },
] as const
