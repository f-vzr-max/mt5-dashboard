'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import type { TradeHistory, Account } from '@/lib/supabase'
import { fmtCurrency, fmtPct, fmtAge } from '@/lib/utils'
import PLDistributionChart from '@/components/charts/PLDistributionChart.dynamic'
import TradeTable from '@/components/tables/TradeTable'

type DatePreset = 'today' | '7d' | '30d' | 'all'
type WinLoss = 'all' | 'win' | 'loss'

const PRESET_LABELS: { key: DatePreset; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: 'all', label: 'ALL' },
]

function presetStart(preset: DatePreset): Date | null {
  const now = new Date()
  if (preset === 'today') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  }
  if (preset === '7d') return new Date(Date.now() - 7 * 86400_000)
  if (preset === '30d') return new Date(Date.now() - 30 * 86400_000)
  return null
}

export default function HistoryClient({
  trades,
  accounts,
  offset = 0,
  limit = 500,
  total,
}: {
  trades: TradeHistory[]
  accounts: Account[]
  offset?: number
  limit?: number
  total?: number
}) {
  const totalKnown = total ?? trades.length
  const hasMore = offset + trades.length < totalKnown
  const nextOffset = offset + limit
  const [accountId, setAccountId] = useState('')
  const [symbol, setSymbol] = useState('')
  const [direction, setDirection] = useState('')
  const [datePreset, setDatePreset] = useState<DatePreset>('all')
  const [winLoss, setWinLoss] = useState<WinLoss>('all')

  const filtered = useMemo(() => {
    const cutoff = presetStart(datePreset)
    return trades.filter(t => {
      if (accountId && t.account_id !== accountId) return false
      if (symbol && !(t.symbol ?? '').toLowerCase().includes(symbol.toLowerCase())) return false
      if (direction && t.direction !== direction) return false
      if (cutoff && t.closed_at && new Date(t.closed_at) < cutoff) return false
      if (winLoss === 'win' && (t.net_profit ?? 0) < 0) return false
      if (winLoss === 'loss' && (t.net_profit ?? 0) >= 0) return false
      return true
    })
  }, [trades, accountId, symbol, direction, datePreset, winLoss])

  const stats = useMemo(() => {
    const total = filtered.length
    const wins = filtered.filter(t => (t.net_profit ?? 0) >= 0).length
    const winRate = total > 0 ? (wins / total) * 100 : 0
    const netPL = filtered.reduce((s, t) => s + (t.net_profit ?? 0), 0)
    const totalPips = filtered.reduce((s, t) => s + (t.pips ?? 0), 0)
    const avgHold = total > 0
      ? filtered.reduce((s, t) => s + (t.duration_seconds ?? 0), 0) / total
      : null
    const grossProfit = filtered.filter(t => (t.net_profit ?? 0) > 0).reduce((s, t) => s + (t.net_profit ?? 0), 0)
    const grossLoss = Math.abs(filtered.filter(t => (t.net_profit ?? 0) < 0).reduce((s, t) => s + (t.net_profit ?? 0), 0))
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : null
    return { total, winRate, netPL, totalPips, avgHold, profitFactor }
  }, [filtered])

  return (
    <div className="p-3 sm:p-6 space-y-4 sm:space-y-6">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-100">Trade History</h1>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2 items-center">
        <label htmlFor="history-account" className="sr-only">Account filter</label>
        <select
          id="history-account"
          value={accountId}
          onChange={e => setAccountId(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-300 text-sm rounded px-2 py-1.5 min-h-9 w-full sm:w-auto"
        >
          <option value="">All accounts</option>
          {accounts.map(a => (
            <option key={a.id} value={a.id}>{a.label ?? a.account_number}</option>
          ))}
        </select>

        <label htmlFor="history-symbol" className="sr-only">Symbol filter</label>
        <input
          id="history-symbol"
          type="text"
          value={symbol}
          onChange={e => setSymbol(e.target.value)}
          placeholder="Symbol..."
          className="bg-slate-800 border border-slate-700 text-slate-300 text-sm rounded px-2 py-1.5 min-h-9 w-full sm:w-32"
        />

        <label htmlFor="history-direction" className="sr-only">Direction filter</label>
        <select
          id="history-direction"
          value={direction}
          onChange={e => setDirection(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-300 text-sm rounded px-2 py-1.5 min-h-9 flex-1 sm:flex-none"
        >
          <option value="">All directions</option>
          <option value="buy">Buy</option>
          <option value="sell">Sell</option>
        </select>

        <div className="flex gap-1 flex-1 sm:flex-none">
          {PRESET_LABELS.map(p => (
            <button
              key={p.key}
              onClick={() => setDatePreset(p.key)}
              className={`flex-1 sm:flex-none px-3 py-1.5 text-xs rounded border transition-colors min-h-9 ${
                datePreset === p.key
                  ? 'bg-slate-600 border-slate-500 text-slate-100'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <label htmlFor="history-result" className="sr-only">Win/loss filter</label>
        <select
          id="history-result"
          value={winLoss}
          onChange={e => setWinLoss(e.target.value as WinLoss)}
          className="bg-slate-800 border border-slate-700 text-slate-300 text-sm rounded px-2 py-1.5 min-h-9 flex-1 sm:flex-none"
        >
          <option value="all">All results</option>
          <option value="win">Win</option>
          <option value="loss">Loss</option>
        </select>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
        {[
          { label: 'Total Trades', value: stats.total.toString() },
          { label: 'Win Rate', value: fmtPct(stats.winRate) },
          { label: 'Net P/L', value: fmtCurrency(stats.netPL), cls: stats.netPL >= 0 ? 'text-emerald-400' : 'text-red-400' },
          { label: 'Total Pips', value: stats.totalPips.toFixed(1), cls: stats.totalPips >= 0 ? 'text-emerald-400' : 'text-red-400' },
          { label: 'Avg Hold', value: fmtAge(stats.avgHold) },
          { label: 'Profit Factor', value: stats.profitFactor != null ? stats.profitFactor.toFixed(2) : '—' },
        ].map(s => (
          <div key={s.label} className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 sm:p-3">
            <div className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider mb-1">{s.label}</div>
            <div className={`text-base sm:text-lg font-mono font-bold ${s.cls ?? 'text-slate-100'}`}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* P/L Distribution */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">
          P/L Distribution
        </h2>
        <PLDistributionChart trades={filtered} />
      </div>

      {/* Trade Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">
          Trades ({filtered.length}
          {totalKnown > trades.length ? ` of ${totalKnown}` : ''})
        </h2>
        <TradeTable trades={filtered} accounts={accounts} />

        {hasMore && (
          <div className="mt-4 flex items-center justify-center gap-3 text-xs text-slate-400">
            <span>
              Showing {offset + 1}-{offset + trades.length} of {totalKnown}
            </span>
            <Link
              href={`/history?offset=${nextOffset}`}
              className="px-3 py-1.5 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200"
              prefetch={false}
            >
              Load more
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
