import { describe, expect, it } from 'bun:test'
import { describeFetchError } from './fetch-errors'

const nodeError = (code?: string, causeMessage?: string) =>
  Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error(causeMessage ?? code ?? ''), code ? { code } : {}) })
const bunError = (code: string, message = 'Unable to connect. Is the computer able to access the url?') =>
  Object.assign(new TypeError(message), { code })

describe('describeFetchError', () => {
  it('handles Node (cause.code) and Bun (code) shapes alike', () => {
    expect(describeFetchError(nodeError('ECONNREFUSED'), 10_000)).toBe('Connection refused.')
    expect(describeFetchError(bunError('ConnectionRefused'), 10_000)).toBe('Connection refused.')
    expect(describeFetchError(nodeError('ENOTFOUND'), 10_000)).toBe('Domain not found.')
    expect(describeFetchError(bunError('ENOTFOUND', 'getaddrinfo ENOTFOUND x'), 10_000)).toBe('Domain not found.')
  })

  it('handles Cloudflare Workers, which give only a message', () => {
    expect(describeFetchError(new Error('Network connection lost.'), 10_000)).toBe('Connection refused or dropped.')
    expect(describeFetchError(new Error('internal error; reference = abc123'), 10_000)).toBe("Couldn't connect to the site.")
  })

  it('explains timeouts and certificate problems', () => {
    expect(describeFetchError(Object.assign(new Error('t'), { name: 'TimeoutError' }), 10_000)).toBe('No response within 10s.')
    expect(describeFetchError(nodeError('CERT_HAS_EXPIRED'), 10_000)).toBe("The site's SSL certificate has expired.")
    expect(describeFetchError(nodeError('ERR_TLS_SOMETHING_NEW'), 10_000)).toBe("The site's SSL certificate couldn't be verified.")
  })

  it('never leaks raw runtime wording', () => {
    expect(describeFetchError(nodeError(undefined, 'bad port'), 10_000)).toBe("That port can't be checked.")
    expect(describeFetchError(new TypeError('fetch failed'), 10_000)).toBe("Couldn't connect to the site.")
    expect(describeFetchError(bunError('SomethingNew'), 10_000)).toBe("Couldn't connect to the site.")
  })
})
