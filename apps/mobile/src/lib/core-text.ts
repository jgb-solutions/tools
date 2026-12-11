import type { Messages } from '@jgb/core/i18n'
import { crackTimeParts, type Strength } from '@jgb/core/password'
import type { Translator } from '@jgb-solutions/kit/i18n'

type T = Translator<Messages>

/**
 * Text that shared code (@jgb/core) and the server write in English, said in the app's language.
 * The website keeps its English; the app either builds the text from numbers (wait, duration,
 * crack time) or recognises a known English message and translates it. A message it doesn't know
 * is shown as the server wrote it, so a new server message is never lost, only untranslated.
 */

/** "30 seconds" / "2 minutes": how long to wait after a rate limit (core's waitText, translated). */
export function waitIn(seconds: number, t: T): string {
  return seconds < 90 ? t('coreText.waitSeconds', { count: seconds }) : t('coreText.waitMinutes', { count: Math.ceil(seconds / 60) })
}

/** "45 sec", "3 min", "3 min 20 sec" (core's formatDuration, translated). */
export function duration(seconds: number, t: T): string {
  if (seconds < 60) return t('coreText.durationSec', { count: seconds })
  const min = Math.floor(seconds / 60)
  const sec = seconds % 60
  return sec === 0 ? t('coreText.durationMin', { count: min }) : t('coreText.durationMinSec', { min, sec })
}

const STRENGTH_KEYS = { 1: 'weak', 2: 'fair', 3: 'strong', 4: 'veryStrong' } as const

export const strengthLabel = (strength: Strength, t: T) => t(`coreText.strength.${STRENGTH_KEYS[strength.level]}`)

/** "about 3 centuries"-style crack time (core's crackTime, translated). */
export function crackTimeText(bits: number, t: T): string {
  const time = crackTimeParts(bits)
  if (time.kind === 'instant') return t('coreText.crackInstant')
  if (time.kind === 'universe') return t('coreText.crackUniverse')
  return t(`coreText.crack.${time.unit}`, { count: time.count })
}

type Rule = [RegExp, (m: RegExpMatchArray, t: T) => string]

/** Every English message the app can receive, as written in @jgb/core and apps/web/src/server. */
const RULES: Rule[] = [
  // outbound/fetch-errors.ts, url-safety.ts, safe-fetch.ts, link-preview.ts; the rate-limit error.
  [/^Domain not found\.$/, (_, t) => t('serverText.domainNotFound')],
  [/^Connection refused\.$/, (_, t) => t('serverText.connectionRefused')],
  [/^The connection was reset\.$/, (_, t) => t('serverText.connectionReset')],
  [/^Host unreachable\.$/, (_, t) => t('serverText.hostUnreachable')],
  [/^The site's SSL certificate has expired\.$/, (_, t) => t('serverText.sslExpired')],
  [/^The site's SSL certificate isn't trusted\.$/, (_, t) => t('serverText.sslUntrusted')],
  [/^The site's SSL certificate doesn't match its name\.$/, (_, t) => t('serverText.sslMismatch')],
  [/^The site's SSL certificate couldn't be verified\.$/, (_, t) => t('serverText.sslUnverified')],
  [/^No response within (\d+(?:\.\d+)?)s\.$/, (m, t) => t('serverText.noResponse', { seconds: m[1] })],
  [/^That port can't be checked\.$/, (_, t) => t('serverText.badPort')],
  [/^Connection refused or dropped\.$/, (_, t) => t('serverText.refusedOrDropped')],
  [/^Couldn't connect to the site\.$/, (_, t) => t('serverText.couldntConnect')],
  [/^That link is not a web page \((.+)\)\.$/, (m, t) => t('serverText.notWebPage', { type: m[1] })],
  [/^That address is not publicly reachable\.$/, (_, t) => t('serverText.notPublic')],
  [/^Only http and https URLs are supported\.$/, (_, t) => t('serverText.onlyHttp')],
  [/^Enter a full domain, like example\.com\.$/, (_, t) => t('serverText.fullDomain')],
  [/^Too many redirects\.$/, (_, t) => t('serverText.tooManyRedirects')],
  [/^Too many requests\.$/, (_, t) => t('serverText.tooManyRequests')],
  // link-meta.ts previewIssues, and the HTTP status issue from outbound/link-preview.ts.
  [/^No title: add <title> and an og:title tag\.$/, (_, t) => t('issues.noTitle')],
  [/^No og:title — /, (_, t) => t('issues.noOgTitle')],
  [/^No description: add og:description/, (_, t) => t('issues.noDescription')],
  [/^No og:description — /, (_, t) => t('issues.noOgDescription')],
  [/^No og:image — /, (_, t) => t('issues.noOgImage')],
  [/^og:image is a relative URL\./, (_, t) => t('issues.relativeImage')],
  [
    /^The og:image couldn't be loaded: (.*)$/,
    (m, t) => t('issues.imageNotLoaded', { error: m[1] === 'unknown error' ? t('issues.unknownError') : coreText(m[1], t) }),
  ],
  [/^The image is (\d+)×(\d+); Facebook ignores/, (m, t) => t('issues.imageTooSmall', { width: m[1], height: m[2] })],
  [/^The image is (\d+)×(\d+)\. 1200×630 looks sharpest/, (m, t) => t('issues.imageNotSharp', { width: m[1], height: m[2] })],
  [/^Large previews are cropped to about 1\.91:1/, (_, t) => t('issues.imageCropped')],
  [/^The image is over 5 MB;/, (_, t) => t('issues.imageOver5mb')],
  [/^The image is over 600 KB;/, (_, t) => t('issues.imageOver600kb')],
  [/^The image type is (.+); use JPEG or PNG/, (m, t) => t('issues.imageType', { type: m[1] })],
  [/^No twitter:card — /, (_, t) => t('issues.noTwitterCard')],
  [/^No canonical URL /, (_, t) => t('issues.noCanonical')],
  [/^The title is (\d+) characters;/, (m, t) => t('issues.titleLong', { length: m[1] })],
  [/^The description is (\d+) characters;/, (m, t) => t('issues.descriptionLong', { length: m[1] })],
  [/^The page answered HTTP (\d+);/, (m, t) => t('issues.httpStatus', { status: m[1] })],
  // qr-payloads.ts and qr-style.ts.
  [/^Enter a link\.$/, (_, t) => t('qrErrors.enterLink')],
  [/^Use an http or https link\.$/, (_, t) => t('qrErrors.httpOnly')],
  [/^Enter a full link, like example\.com\.$/, (_, t) => t('qrErrors.fullLink')],
  [/^That doesn’t look like a link\.$/, (_, t) => t('qrErrors.notLink')],
  [/^Enter some text\.$/, (_, t) => t('qrErrors.enterText')],
  [/^Enter the network name\.$/, (_, t) => t('qrErrors.enterNetwork')],
  [/^Enter the password, or choose “No password”\.$/, (_, t) => t('qrErrors.enterPassword')],
  [/^Enter a full international number, like (.+)\.$/, (m, t) => t('qrErrors.fullNumber', { example: m[1] })],
  [/^Enter a valid email address\.$/, (_, t) => t('qrErrors.validEmail')],
  [/^Enter a name\.$/, (_, t) => t('qrErrors.enterName')],
  [/^Enter the phone in international format, like (.+)\.$/, (m, t) => t('qrErrors.phoneFormat', { example: m[1] })],
  [/^Use colors like #0f172a\.$/, (_, t) => t('qrErrors.colorsLike')],
  [/^Low contrast \(([\d.]+):1\)/, (m, t) => t('qrErrors.lowContrast', { ratio: m[1] })],
  [/^Light codes on a dark background/, (_, t) => t('qrErrors.inverted')],
]

/** A message from the server or shared code, in the app's language when the app knows it. */
export function coreText(message: string, t: T): string {
  for (const [pattern, say] of RULES) {
    const match = message.match(pattern)
    if (match) return say(match, t)
  }
  return message
}

/** For tests: the English patterns, to check each still matches what core writes. */
export const CORE_TEXT_PATTERNS = RULES.map(([pattern]) => pattern)
