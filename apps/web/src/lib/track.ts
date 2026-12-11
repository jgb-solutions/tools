import { trackUsage } from '@/server/tools.functions'
import type { UsageEvent, UsageTool } from '@jgb/core/usage-events'

const lastSent = new Map<string, number>()

/** Fire-and-forget usage counter from the browser. Never throws, never blocks the UI. */
export function track<T extends UsageTool>(tool: T, event: UsageEvent<T>, dimension = '') {
  // Drop exact repeats within a second (React dev double-effects, double clicks).
  const key = `${tool}:${event}:${dimension}`
  const now = Date.now()
  if (now - (lastSent.get(key) ?? 0) < 1000) return
  lastSent.set(key, now)

  trackUsage({ data: { tool, event, dimension } }).catch(() => {})
}
