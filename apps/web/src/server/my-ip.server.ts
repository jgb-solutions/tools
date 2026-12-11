import type { MyIp } from '@jgb/core/api'
import { isIP } from 'node:net'
import { getRequestGeo, getRequestPlace } from './geo'
import type { RequestScope } from './request'
import { isPrivateAddress } from '@jgb/core/outbound/url-safety'

/** What's My IP: the caller's IP and approximate location, computed per request and never stored. */
export function readMyIp(req: RequestScope): MyIp {
  const raw = req.ip?.trim() || null
  // Strip the IPv4-mapped IPv6 prefix so "::ffff:1.2.3.4" shows as the IPv4 address it is.
  const ip = raw?.replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, '') ?? null
  const kind = ip ? isIP(ip) : 0
  return {
    ip: ip && kind ? ip : null,
    version: kind === 4 ? 4 : kind === 6 ? 6 : null,
    local: ip && kind ? isPrivateAddress(ip) : false,
    ...getRequestGeo(req.headers),
    ...getRequestPlace(req.headers),
  }
}
