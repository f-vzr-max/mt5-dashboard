'use client'
import { useState, useEffect, useRef } from 'react'
import type { AccountWithSnapshot, AccountSnapshot } from '@/lib/supabase'
import { createClient } from '@/lib/supabase'
import AccountCard from '@/components/cards/AccountCard'
import AccountTypeFilter, { type Filter } from '@/components/AccountTypeFilter'
import { fmtCurrency, plColor } from '@/lib/utils'
import { createTrailingThrottle } from '@/lib/throttle'

interface Props {
  accounts: AccountWithSnapshot[]
  sparklines: Record<string, { equity: number }[]>
}

const FLUSH_INTERVAL_MS = 500

export default function OverviewClient({ accounts: initial, sparklines }: Props) {
  const [accounts, setAccounts] = useState(initial)
  const [type, setType] = useState<Filter>('all')

  // Buffer incoming snapshots, coalesced by account_id (latest wins).
  // Cap renders to ~2/sec across all accounts under burst.
  const pendingRef = useRef<Map<string, AccountSnapshot>>(new Map())

  useEffect(() => {
    const supabase = createClient()

    const flush = createTrailingThrottle(() => {
      const batch = pendingRef.current
      if (batch.size === 0) return
      // Snapshot + reset before setState so any updates that race with the
      // flush land in the next batch instead of being dropped.
      const updates = batch
      pendingRef.current = new Map()
      setAccounts((prev) =>
        prev.map((a) => {
          const next = updates.get(a.id)
          return next ? { ...a, latest_snapshot: next } : a
        }),
      )
    }, FLUSH_INTERVAL_MS)

    const channel = supabase
      .channel('overview-snapshots')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'account_snapshots' },
        (payload) => {
          const snap = payload.new as AccountSnapshot
          // Keep only the latest snapshot per account in the pending batch.
          pendingRef.current.set(snap.account_id, snap)
          flush.call()
        },
      )
      .subscribe()

    return () => {
      flush.cancel()
      supabase.removeChannel(channel)
    }
  }, [])

  // Banner totals reflect the visible (filtered) cards so numbers always match what's shown.
  const visible = type === 'all' ? accounts : accounts.filter((a) => a.account_type === type)

  const totalEquity = visible.reduce((s, a) => s + (a.latest_snapshot?.equity ?? 0), 0)
  const totalFloat = visible.reduce((s, a) => s + (a.latest_snapshot?.floating_pl ?? 0), 0)
  const totalPositions = visible.reduce((s, a) => s + a.open_position_count, 0)
  const totalLots = visible.reduce((s, a) => s + (a.latest_snapshot?.total_lots ?? 0), 0)
  const online = visible.filter((a) => a.connection?.status === 'connected').length

  const banner = [
    { label: 'Total Equity', value: fmtCurrency(totalEquity), cls: 'text-slate-100' },
    { label: 'Total Float P/L', value: fmtCurrency(totalFloat), cls: plColor(totalFloat) },
    { label: 'Open Positions', value: String(totalPositions), cls: 'text-slate-100' },
    { label: 'Total Lots', value: totalLots.toFixed(2), cls: 'text-slate-100' },
    {
      label: 'Online',
      value: `${online} / ${visible.length}`,
      cls: online === visible.length ? 'text-emerald-400' : 'text-amber-400',
    },
  ]

  return (
    <div className="p-3 sm:p-6">
      {/* Portfolio banner */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2 sm:gap-3 mb-6 sm:mb-8">
        {banner.map(({ label, value, cls }) => (
          <div
            key={label}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 sm:px-4 py-2.5 sm:py-3"
          >
            <div className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider mb-1">
              {label}
            </div>
            <div className={`text-base sm:text-lg font-bold font-mono ${cls}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* Account cards grid */}
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Accounts ({visible.length})
        </div>
        <AccountTypeFilter id="overview-type-filter" value={type} onChange={setType} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visible.map((account) => (
          <AccountCard
            key={account.id}
            account={account}
            recentSnapshots={sparklines[account.id] ?? []}
          />
        ))}
      </div>
    </div>
  )
}
