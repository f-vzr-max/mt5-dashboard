'use client'
import { useState, useMemo } from 'react'
import type { MagicPerformance, Account } from '@/lib/supabase'
import { fmtCurrency, fmtNum, fmtAge, fmtTimeAgo, plColor } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  latestLive as buildLatestLive,
  historyByMagic as buildHistoryByMagic,
  type EAHistoryRow,
} from '@/lib/eaAggregation'

type HistoryRow = EAHistoryRow

interface Props {
  liveData: MagicPerformance[]
  historyData: HistoryRow[]
  accounts: Pick<Account, 'id' | 'label' | 'machine'>[]
}

type Tab = 'live' | 'history' | 'heatmap'

export default function EAClient({ liveData, historyData, accounts }: Props) {
  const [tab, setTab] = useState<Tab>('live')
  const [filterMagic, setFilterMagic] = useState('')
  const [filterAccount, setFilterAccount] = useState('')

  const accountLabel = useMemo(
    () => Object.fromEntries(accounts.map(a => [a.id, a.label ?? a.id])),
    [accounts],
  )

  // Latest per (account_id, magic)
  const latestLive = useMemo(() => buildLatestLive(liveData), [liveData])

  const filteredLive = useMemo(
    () =>
      latestLive.filter(r => {
        if (filterMagic && !String(r.magic).includes(filterMagic)) return false
        if (filterAccount && r.account_id !== filterAccount) return false
        return true
      }),
    [latestLive, filterMagic, filterAccount],
  )

  // History aggregated by magic
  const historyByMagic = useMemo(
    () => buildHistoryByMagic(historyData, filterAccount || undefined),
    [historyData, filterAccount],
  )

  // Heat matrix: magics × accounts
  const heatData = useMemo(() => {
    const magics = [...new Set(latestLive.map(r => r.magic))].sort((a, b) => a - b)
    const accts = [...new Set(latestLive.map(r => r.account_id))]
    const lookup = new Map<string, MagicPerformance>()
    for (const r of latestLive) lookup.set(`${r.account_id}:${r.magic}`, r)
    return { magics, accts, lookup }
  }, [latestLive])

  const plCell = (v: number | null) => {
    if (v == null) return 'bg-slate-800/30 text-slate-600'
    if (v > 0) return 'bg-emerald-900/40 text-emerald-400'
    return 'bg-red-900/40 text-red-400'
  }

  return (
    <div>
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-4 sm:mb-5">
        {(['live', 'history', 'heatmap'] as Tab[]).map(t => (
          <Button
            key={t}
            variant={tab === t ? 'active' : 'outline'}
            size="sm"
            onClick={() => setTab(t)}
          >
            {t === 'live' ? 'Live' : t === 'history' ? 'History (30d)' : 'Heat Matrix'}
          </Button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <input
          value={filterMagic}
          onChange={e => setFilterMagic(e.target.value)}
          placeholder="Filter magic..."
          className="bg-slate-800 text-slate-100 px-3 py-1.5 min-h-9 rounded border border-slate-700 text-sm w-full sm:w-36"
        />
        <select
          value={filterAccount}
          onChange={e => setFilterAccount(e.target.value)}
          className="bg-slate-800 text-slate-100 px-3 py-1.5 min-h-9 rounded border border-slate-700 text-sm flex-1 sm:flex-none"
        >
          <option value="">All accounts</option>
          {accounts.map(a => (
            <option key={a.id} value={a.id}>
              {a.label ?? a.id}
            </option>
          ))}
        </select>
      </div>

      {/* Live tab */}
      {tab === 'live' && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto scroll-hint-right md:[mask-image:none]">
          <table className="w-full text-sm text-left text-slate-300">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-800">
              <tr>
                {[
                  'Magic',
                  'Account',
                  'Pos',
                  'Lots',
                  'Float P/L',
                  'Net P/L',
                  'Avg Age',
                  'Symbols',
                  'Updated',
                ].map(h => (
                  <th key={h} className="py-2.5 px-4 font-medium whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredLive.map(r => (
                <tr
                  key={`${r.account_id}:${r.magic}`}
                  className="border-b border-slate-800/50 hover:bg-slate-800/20"
                >
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-200">{r.magic}</td>
                  <td className="py-2.5 px-4 text-slate-400">
                    {accountLabel[r.account_id] ?? r.account_id}
                  </td>
                  <td className="py-2.5 px-4 text-center">{r.position_count ?? '—'}</td>
                  <td className="py-2.5 px-4 font-mono">{fmtNum(r.total_lots)}</td>
                  <td className={`py-2.5 px-4 font-mono ${plColor(r.total_floating_profit)}`}>
                    {fmtCurrency(r.total_floating_profit)}
                  </td>
                  <td className={`py-2.5 px-4 font-mono ${plColor(r.total_net_profit)}`}>
                    {fmtCurrency(r.total_net_profit)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-400">{fmtAge(r.avg_duration_seconds)}</td>
                  <td className="py-2.5 px-4 text-slate-500 text-xs">{r.symbols ?? '—'}</td>
                  <td className="py-2.5 px-4 text-slate-600 text-xs">
                    {fmtTimeAgo(r.sampled_at)}
                  </td>
                </tr>
              ))}
              {filteredLive.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-600">
                    No live positions
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* History tab */}
      {tab === 'history' && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto scroll-hint-right md:[mask-image:none]">
          <table className="w-full text-sm text-left text-slate-300">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-800">
              <tr>
                {['Magic', 'Trades', 'Win %', 'Net P/L', 'Avg Pips', 'Avg Hold'].map(h => (
                  <th key={h} className="py-2.5 px-4 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {historyByMagic.map(r => (
                <tr key={r.magic} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-200">{r.magic}</td>
                  <td className="py-2.5 px-4">{r.trades}</td>
                  <td
                    className={`py-2.5 px-4 font-mono ${r.winRate >= 50 ? 'text-emerald-400' : 'text-red-400'}`}
                  >
                    {r.winRate.toFixed(1)}%
                  </td>
                  <td className={`py-2.5 px-4 font-mono ${plColor(r.netPnl)}`}>
                    {fmtCurrency(r.netPnl)}
                  </td>
                  <td className={`py-2.5 px-4 font-mono ${plColor(r.avgPips)}`}>
                    {r.avgPips.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-400">{fmtAge(r.avgHold)}</td>
                </tr>
              ))}
              {historyByMagic.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-600">
                    No closed trades in last 30 days
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Heat matrix tab */}
      {tab === 'heatmap' && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4 overflow-x-auto scroll-hint-right md:[mask-image:none]">
          <p className="text-xs text-slate-500 mb-3">
            Net P/L per EA (rows) × Account (columns)
          </p>
          <table className="text-[11px] sm:text-xs text-left border-separate border-spacing-0">
            <thead>
              <tr>
                <th className="py-1 pr-2 sm:pr-4 text-slate-500 sticky left-0 bg-slate-900 z-10">Magic</th>
                {heatData.accts.map(aid => (
                  <th
                    key={aid}
                    className="py-1 px-1.5 sm:px-2 text-slate-500 font-normal whitespace-nowrap"
                  >
                    {(accountLabel[aid] ?? aid).slice(0, 10)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatData.magics.map(magic => (
                <tr key={magic}>
                  <td className="py-1 pr-2 sm:pr-4 font-mono font-bold text-slate-300 sticky left-0 bg-slate-900 z-10 border-r border-slate-800">{magic}</td>
                  {heatData.accts.map(aid => {
                    const row = heatData.lookup.get(`${aid}:${magic}`)
                    return (
                      <td
                        key={aid}
                        className={`py-1 px-1.5 sm:px-2 text-center rounded font-mono whitespace-nowrap ${plCell(row?.total_net_profit ?? null)}`}
                      >
                        {row ? fmtCurrency(row.total_net_profit) : '·'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
