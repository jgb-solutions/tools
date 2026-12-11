/**
 * Print anonymous usage counts per tool/event for the last N days (default 30).
 *   bun run usage --remote        # the live database
 *   bun run usage 7               # the local dev database, last 7 days
 */
import { d1 } from './d1'

const days = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 30)
const since = new Date(Date.now() - days * 86400_000).toISOString().slice(0, 10)

console.log(`Usage, last ${days} days\n`)
console.table(
  d1(`select tool, event, case dimension when '' then '—' else dimension end as detail, sum(count) as count
      from usage_daily where day >= '${since}'
      group by tool, event, dimension order by tool, event, sum(count) desc`),
)
console.log('\nMost-checked domains (Is It Down)')
console.table(d1('select domain, checks, last_status from domain_stats order by checks desc limit 10'))
