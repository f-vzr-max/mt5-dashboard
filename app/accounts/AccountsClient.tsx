'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { AccountWithSnapshot } from '@/lib/supabase'
import { fmtCurrency, fmtPct, plColor, marginColor, fmtTimeAgo } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import AccountTypeFilter, { type Filter } from '@/components/AccountTypeFilter'

type SortKey = 'equity' | 'floating_pl' | 'margin_level_pct' | 'drawdown_from_peak_pct'

const SORT_LABELS: Record<SortKey, string> = {
  equity: 'Equity',
  floating_pl: 'Float P/L',
  margin_level_pct: 'Margin %',
  drawdown_from_peak_pct: 'Peak DD',
}

export default function AccountsClient({ accounts }: { accounts: AccountWithSnapshot[] }) {
  const [sort, setSort] = useState<SortKey>('equity')
  const [desc, setDesc] = useState(true)
  const [type, setType] = useState<Filter>('all')
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const navigate = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    setPendingId(id)
    startTransition(() => router.push(`/details/${id}`))
  }

  const toggle = (key: SortKey) => {
    if (sort === key) setDesc(d => !d)
    else { setSort(key); setDesc(true) }
  }

  const getSortValue = (a: AccountWithSnapshot): number | null => {
    const s = a.latest_snapshot
    if (!s) return null
    switch (sort) {
      case 'equity': return s.equity
      case 'floating_pl': return s.floating_pl
      case 'margin_level_pct': return s.margin_level_pct
      case 'drawdown_from_peak_pct': return s.drawdown_from_peak_pct
    }
  }

  const visible = type === 'all' ? accounts : accounts.filter(a => a.account_type === type)

  const sorted = [...visible].sort((a, b) => {
    const av = getSortValue(a) ?? -Infinity
    const bv = getSortValue(b) ?? -Infinity
    return desc ? bv - av : av - bv
  })

  const sortStateOf = (k: SortKey): 'ascending' | 'descending' | 'none' =>
    sort === k ? (desc ? 'descending' : 'ascending') : 'none'

  const SortBtn = ({ k, label }: { k: SortKey; label: string }) => {
    const active = sort === k
    return (
      <button
        onClick={() => toggle(k)}
        className="hover:text-slate-300 transition-colors"
        aria-label={
          active
            ? `${label}, sorted ${desc ? 'descending' : 'ascending'}, click to reverse`
            : `Sort by ${label}`
        }
      >
        {label} <span aria-hidden="true">{active ? (desc ? '↓' : '↑') : ''}</span>
      </button>
    )
  }

  const isRowPending = (id: string) => isPending && pendingId === id

  return (
    <div className="p-3 sm:p-6">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-100 mb-4 sm:mb-6">Accounts</h1>

      {/* Mobile: filter + sort selector + cards */}
      <div className="md:hidden mb-3 flex items-center gap-2 text-xs">
        <AccountTypeFilter id="accounts-mobile-type" value={type} onChange={setType} />
        <label htmlFor="accounts-mobile-sort" className="text-slate-400">Sort:</label>
        <select
          id="accounts-mobile-sort"
          aria-label="Sort accounts by"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="bg-slate-800 border border-slate-700 text-slate-300 rounded px-2 py-1 flex-1"
        >
          {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
            <option key={k} value={k}>{SORT_LABELS[k]}</option>
          ))}
        </select>
        <button
          onClick={() => setDesc(d => !d)}
          className="bg-slate-800 border border-slate-700 text-slate-300 rounded px-2 py-1 min-w-9"
          aria-label="Toggle sort direction"
        >
          {desc ? '↓' : '↑'}
        </button>
      </div>
      <div className="md:hidden space-y-2">
        {sorted.map(a => {
          const s = a.latest_snapshot
          const isOk = a.connection?.status === 'connected'
          const isErr = a.connection?.status === 'error' || a.connection?.status === 'timeout'
          const pending = isRowPending(a.id)
          return (
            <a
              key={a.id}
              href={`/details/${a.id}`}
              onClick={(e) => navigate(e, a.id)}
              aria-busy={pending}
              className={`block bg-slate-900 border border-slate-800 rounded-lg p-3 hover:border-slate-700 transition-colors ${pending ? 'ring-2 ring-blue-500' : ''}`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <div className="font-medium text-slate-100 truncate">{a.label ?? a.id}</div>
                  <div className="text-[11px] text-slate-400 truncate">{a.machine} · #{a.account_number}</div>
                </div>
                <Badge variant={isOk ? 'success' : isErr ? 'error' : 'warning'}>
                  {a.connection?.status ?? '—'}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                <div className="flex justify-between"><span className="text-slate-400">Equity</span><span className="font-mono text-slate-100">{fmtCurrency(s?.equity ?? null, a.currency ?? 'USD')}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Float P/L</span><span className={`font-mono ${plColor(s?.floating_pl ?? null)}`}>{fmtCurrency(s?.floating_pl ?? null, a.currency ?? 'USD')}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Today P/L</span><span className={`font-mono ${plColor(a.closed_pl_today ?? 0)}`}>{fmtCurrency(a.closed_pl_today ?? 0, a.currency ?? 'USD')}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Margin %</span><span className={`font-mono ${marginColor(s?.margin_level_pct ?? null)}`}>{fmtPct(s?.margin_level_pct ?? null)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Peak DD</span><span className={`font-mono ${s?.drawdown_from_peak_pct && s.drawdown_from_peak_pct > 0 ? 'text-red-400' : 'text-slate-400'}`}>{fmtPct(s?.drawdown_from_peak_pct ?? null)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Lots</span><span className="font-mono text-slate-300">{s?.total_lots != null ? s.total_lots.toFixed(2) : '—'}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Updated</span><span className="text-slate-400">{fmtTimeAgo(s?.sampled_at)}</span></div>
              </div>
            </a>
          )
        })}
      </div>

      {/* Desktop: filter row + full table */}
      <div className="hidden md:flex items-center mb-3">
        <AccountTypeFilter id="accounts-desktop-type" value={type} onChange={setType} />
      </div>
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-300">
          <thead className="text-xs uppercase text-slate-400 border-b border-slate-800">
            <tr>
              <th scope="col" className="py-2 pr-4 font-medium">Account</th>
              <th scope="col" className="py-2 pr-4 font-medium">Status</th>
              <th scope="col" aria-sort={sortStateOf('equity')} className="py-2 pr-4 font-medium"><SortBtn k="equity" label="Equity" /></th>
              <th scope="col" className="py-2 pr-4 font-medium">Balance</th>
              <th scope="col" aria-sort={sortStateOf('floating_pl')} className="py-2 pr-4 font-medium"><SortBtn k="floating_pl" label="Float P/L" /></th>
              <th scope="col" className="py-2 pr-4 font-medium">Today P/L</th>
              <th scope="col" aria-sort={sortStateOf('margin_level_pct')} className="py-2 pr-4 font-medium"><SortBtn k="margin_level_pct" label="Margin %" /></th>
              <th scope="col" aria-sort={sortStateOf('drawdown_from_peak_pct')} className="py-2 pr-4 font-medium"><SortBtn k="drawdown_from_peak_pct" label="Peak DD" /></th>
              <th scope="col" className="py-2 pr-4 font-medium">Lots</th>
              <th scope="col" className="py-2 font-medium">Last Data</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(a => {
              const s = a.latest_snapshot
              const isOk = a.connection?.status === 'connected'
              const isErr = a.connection?.status === 'error' || a.connection?.status === 'timeout'
              const pending = isRowPending(a.id)
              return (
                <tr key={a.id} className={`border-b border-slate-800/50 hover:bg-slate-800/20 ${pending ? 'bg-slate-800/40' : ''}`}>
                  <td className="py-2.5 pr-4">
                    <a
                      href={`/details/${a.id}`}
                      onClick={(e) => navigate(e, a.id)}
                      aria-busy={pending}
                      className="hover:text-blue-400 transition-colors"
                    >
                      <div className="font-medium text-slate-100">{a.label ?? a.id}</div>
                      <div className="text-xs text-slate-400">{a.machine} · #{a.account_number}</div>
                    </a>
                  </td>
                  <td className="py-2.5 pr-4">
                    <Badge variant={isOk ? 'success' : isErr ? 'error' : 'warning'}>
                      {a.connection?.status ?? 'unknown'}
                    </Badge>
                  </td>
                  <td className="py-2.5 pr-4 font-mono">{fmtCurrency(s?.equity ?? null, a.currency ?? 'USD')}</td>
                  <td className="py-2.5 pr-4 font-mono text-slate-400">{fmtCurrency(s?.balance ?? null, a.currency ?? 'USD')}</td>
                  <td className={`py-2.5 pr-4 font-mono ${plColor(s?.floating_pl ?? null)}`}>{fmtCurrency(s?.floating_pl ?? null, a.currency ?? 'USD')}</td>
                  <td className={`py-2.5 pr-4 font-mono ${plColor(a.closed_pl_today ?? 0)}`}>{fmtCurrency(a.closed_pl_today ?? 0, a.currency ?? 'USD')}</td>
                  <td className={`py-2.5 pr-4 font-mono ${marginColor(s?.margin_level_pct ?? null)}`}>{fmtPct(s?.margin_level_pct ?? null)}</td>
                  <td className={`py-2.5 pr-4 font-mono ${s?.drawdown_from_peak_pct && s.drawdown_from_peak_pct > 0 ? 'text-red-400' : 'text-slate-400'}`}>{fmtPct(s?.drawdown_from_peak_pct ?? null)}</td>
                  <td className="py-2.5 pr-4 font-mono text-slate-300">{s?.total_lots != null ? s.total_lots.toFixed(2) : '—'}</td>
                  <td className="py-2.5 text-slate-400 text-xs">{fmtTimeAgo(s?.sampled_at)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
