/// <reference types="node" />
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { isDevOrTest } from './test-mode'

/** Thrown when a host resolves to a private/internal address. */
export class BlockedHostError extends Error {
  constructor() {
    super('That address is not publicly reachable.')
    this.name = 'BlockedHostError'
  }
}

/** Normalize user input ("example.com", "http://x.y/path") into an http(s) URL. */
export function normalizeUrl(input: string): URL {
  const trimmed = input.trim()
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  const url = new URL(withScheme)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Only http and https URLs are supported.')
  if (!url.hostname.includes('.') && isIP(url.hostname) === 0) throw new Error('Enter a full domain, like example.com.')
  return url
}

/** True for loopback, private, link-local, CGNAT, multicast and other non-public ranges. */
export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split('.').map(Number)
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19))
    )
  }
  const v6 = ip.toLowerCase()
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
  if (mapped) return isPrivateAddress(mapped[1])
  return v6 === '::' || v6 === '::1' || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6) || v6.startsWith('ff')
}

export async function assertPublicHost(hostname: string) {
  const host = hostname.replace(/^\[|\]$/g, '')
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map((a) => a.address)
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
    throw new BlockedHostError()
  }
}

/**
 * Test-only escape hatch: exact hostnames listed in E2E_ALLOWED_HOSTS (comma-separated) skip the
 * private-address check, so end-to-end tests can check a local server. Off in production (unless
 * this is the E2E test server).
 */
export function isTestAllowedHost(hostname: string): boolean {
  if (!isDevOrTest()) return false
  const allowed = (process.env.E2E_ALLOWED_HOSTS ?? '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean)
  return allowed.includes(hostname.replace(/^\[|\]$/g, ''))
}
