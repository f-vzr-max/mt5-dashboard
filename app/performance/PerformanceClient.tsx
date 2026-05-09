'use client'

import { useState, useMemo } from 'react'
import type { DailySummary, Account } from '@/lib/supabase'
import { fmtCurrency, fmtPct, plColor } from '@/lib/utils'
import DailyBarChart from '@/components/charts/DailyBarChart.dynamic'
import { aggregate, toAggRow, aggToDailySummary, type AggRow } from '@/lib/aggregate'

export default function PerformanceClient({
  summaries,
  accounts,
}: {
  summaries: DailySummary[]
  accounts: Account[]
}) {
  const [accountId, setAccountId] = useState('')

  const filtered = useMemo<AggRow[]>(() => {
    if (!accountId) {
      return aggregate(summaries)
    }
    return summaries
      .filter(s => s.account_id === accountId)
      .map(toAggRow)
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [summaries, accountId])

  const chartData: DailySummary[] = filtered.map(aggToDailySummary)

  return (
    <div className="p-3 sm:p-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-100">Performance</h1>
        <select
          value={accountId}
          onChange={e => setAccountId(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-300 text-sm rounded px-2 py-1.5 min-h-9 w-full sm:w-auto"
        >
          <option value="">All accounts</option>
          {accounts.map(a => (
            <option key={a.id} value={a.id}>{a.label ?? a.account_number}</option>
          ))}
        </select>
      </div>

      {/* Daily P/L Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">
          Daily P/L (90 days)
        </h2>
        <DailyBarChart data={chartData} />
      </div>

      {/* Stats Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">
          Daily Breakdown
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-300">
            <thead>
              <tr className="text-xs uppercase text-slate-500 border-b border-slate-800">
                {['Date', 'Trades', 'Win %', 'Net P/L', 'Profit Factor', 'Max DD %'].map(h => (
                  <th key={h} className="py-2 pr-4 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(row => (
                <tr key={row.date} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                  <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">{row.date}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{row.trades_closed}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{fmtPct(row.win_rate_pct)}</td>
                  <td className={`py-2.5 pr-4 font-mono text-xs ${plColor(row.net_pnl)}`}>
                    {fmtCurrency(row.net_pnl)}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs">
                    {row.profit_factor != null ? row.profit_factor.toFixed(2) : '—'}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-amber-400">
                    {row.max_drawdown_pct != null ? `${row.max_drawdown_pct.toFixed(2)}%` : '—'}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-600">No data</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
