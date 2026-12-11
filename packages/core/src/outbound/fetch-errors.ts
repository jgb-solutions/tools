/**
 * Turn a failed `fetch` into a short, human message. Runtimes report failures differently: Node
 * wraps a `cause` with POSIX codes (ECONNREFUSED), Bun sets its own codes (ConnectionRefused), and
 * Cloudflare Workers only give a message ("Network connection lost."; on the live network, origins
 * that refuse or time out usually answer with a 52x status instead, reported as down).
 */
type FetchError = Error & { code?: string; cause?: { code?: string; message?: string } }

const BY_CODE: Record<string, string> = {
  ENOTFOUND: 'Domain not found.',
  EAI_AGAIN: 'Domain not found.',
  ECONNREFUSED: 'Connection refused.',
  ConnectionRefused: 'Connection refused.',
  ECONNRESET: 'The connection was reset.',
  ConnectionClosed: 'The connection was reset.',
  EHOSTUNREACH: 'Host unreachable.',
  ENETUNREACH: 'Host unreachable.',
  CERT_HAS_EXPIRED: "The site's SSL certificate has expired.",
  DEPTH_ZERO_SELF_SIGNED_CERT: "The site's SSL certificate isn't trusted.",
  SELF_SIGNED_CERT_IN_CHAIN: "The site's SSL certificate isn't trusted.",
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "The site's SSL certificate isn't trusted.",
  ERR_TLS_CERT_ALTNAME_INVALID: "The site's SSL certificate doesn't match its name.",
}

export function describeFetchError(e: unknown, timeoutMs: number): string {
  const err = e as FetchError
  if (err?.name === 'TimeoutError' || err?.name === 'AbortError') return `No response within ${timeoutMs / 1000}s.`
  const code = err?.cause?.code ?? err?.code
  if (code && BY_CODE[code]) return BY_CODE[code]
  if (err?.cause?.message === 'bad port') return "That port can't be checked."
  if (/network connection lost/i.test(err?.message ?? '')) return 'Connection refused or dropped.'
  if (code && /CERT|TLS|SSL/i.test(code)) return "The site's SSL certificate couldn't be verified."
  return "Couldn't connect to the site."
}
