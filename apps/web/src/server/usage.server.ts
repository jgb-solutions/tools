import { recordUsage } from './record-usage'
import type { RequestScope } from './request'

/** Count one anonymous usage event from a client (web or mobile). The router rate-limits it first. */
export async function trackUsageEvent(req: RequestScope, event: { tool: string; event: string; dimension: string }): Promise<void> {
  await recordUsage(req.headers, event.tool, event.event, event.dimension)
}
