import { FaGlobeAmericas } from 'react-icons/fa'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Fragment, useState } from 'react'
import { Card, Empty, PageTitle, RangePicker } from '@/components/admin/ui'
import { PageSkeleton } from '@/components/admin/PageSkeleton'
import { validateRangeSearch } from '@/components/admin/range'
import { countryFlag, countryName } from '@jgb/core/geo-format'
import { getVisitorLocations } from '@/server/admin.functions'
import { TOOLS } from '@/tools'

export const Route = createFileRoute('/admin/locations')({
  validateSearch: validateRangeSearch,
  loaderDeps: ({ search }) => ({ days: search.days ?? 30 }),
  loader: ({ deps }) => getVisitorLocations({ data: { days: deps.days } }),
  component: LocationsPage,
  pendingComponent: PageSkeleton,
})

const TOOL_COLUMNS = TOOLS.map((t) => ({ id: t.id, label: t.name }))
const LOOKUPS_SLUG = TOOLS.find((t) => t.id === 'is-it-down')!.slug

function LocationsPage() {
  const { days, rows, lookupCountries } = Route.useLoaderData()
  const [open, setOpen] = useState<string | null>(null)
  const totalUses = rows.reduce((s, r) => s + r.total, 0)
  const totalLookups = lookupCountries.reduce((s, r) => s + r.lookups, 0)

  return (
    <>
      <PageTitle
        icon={FaGlobeAmericas}
        title="Locations"
        subtitle="Approximate visitor location (country · region) from the hosting edge. No IPs or cities are stored."
        actions={<RangePicker days={days} />}
      />

      <div className="grid lg:grid-cols-[2fr_1fr] gap-4">
        <Card title={`Tool uses by location · ${totalUses.toLocaleString('en-US')} total`}>
          {rows.length === 0 ? (
            <Empty>
              No tool uses with a location yet. Location is recorded on the live site (Cloudflare knows each visitor’s approximate
              location).
            </Empty>
          ) : (
            <div className="overflow-x-auto -mx-5">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wider text-slate-300">
                  <tr className="border-b border-white/10">
                    <th className="px-5 py-2 font-semibold">Country</th>
                    {TOOL_COLUMNS.map((t) => (
                      <th key={t.id} className="px-3 py-2 font-semibold text-right">
                        {t.label}
                      </th>
                    ))}
                    <th className="px-5 py-2 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="text-slate-100">
                  {rows.map((r) => {
                    const key = r.country ?? '??'
                    const isOpen = open === key
                    const share = totalUses ? (r.total / totalUses) * 100 : 0
                    return (
                      <Fragment key={key}>
                        <tr className="border-t border-white/5 hover:bg-white/5">
                          <td className="px-5 py-2">
                            <button
                              type="button"
                              disabled={r.regions.length === 0}
                              onClick={() => setOpen(isOpen ? null : key)}
                              aria-expanded={isOpen}
                              className="flex items-center gap-2 text-left disabled:cursor-default"
                            >
                              <span className="w-3 text-xs text-slate-400">{r.regions.length ? (isOpen ? '▾' : '▸') : ''}</span>
                              <span aria-hidden="true">{countryFlag(r.country)}</span>
                              <span>{countryName(r.country)}</span>
                              <span className="text-xs text-slate-400 tabular-nums">{share.toFixed(0)}%</span>
                            </button>
                          </td>
                          {TOOL_COLUMNS.map((t) => (
                            <td key={t.id} className="px-3 py-2 text-right tabular-nums">
                              {(r.byTool[t.id] ?? 0).toLocaleString('en-US')}
                            </td>
                          ))}
                          <td className="px-5 py-2 text-right font-semibold tabular-nums">{r.total.toLocaleString('en-US')}</td>
                        </tr>
                        {isOpen &&
                          r.regions.map((reg) => (
                            <tr key={reg.region} className="bg-white/[0.03] text-slate-300">
                              <td className="py-1.5 pl-16 pr-5">Region {reg.region}</td>
                              <td colSpan={TOOL_COLUMNS.length} />
                              <td className="px-5 py-1.5 text-right tabular-nums">{reg.uses.toLocaleString('en-US')}</td>
                            </tr>
                          ))}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title={`Is It Down lookups by location · ${totalLookups.toLocaleString('en-US')}`}>
          {lookupCountries.length === 0 ? (
            <Empty>No lookups in this period.</Empty>
          ) : (
            <ul className="space-y-2">
              {lookupCountries.map((c) => {
                const pct = totalLookups ? (c.lookups / totalLookups) * 100 : 0
                return (
                  <li key={c.country ?? '??'}>
                    <Link
                      to="/admin/tools/$tool/lookups"
                      params={{ tool: LOOKUPS_SLUG }}
                      search={{ country: c.country ?? '??' }}
                      className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm hover:text-white"
                    >
                      <span className="truncate text-slate-200">
                        <span aria-hidden="true">{countryFlag(c.country)}</span> {countryName(c.country)}
                      </span>
                      <span className="tabular-nums text-slate-100">{c.lookups.toLocaleString('en-US')}</span>
                      <span className="col-span-2 h-1.5 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
                        <span className="block h-full rounded-full bg-sky-400" style={{ width: `${pct}%` }} />
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
