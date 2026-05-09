'use client'
import { useMemo } from 'react'
import type { PortfolioExposure, Account } from '@/lib/supabase'
import { fmtNum, fmtCurrency, plColor } from '@/lib/utils'
import ExposureBar from '@/components/charts/ExposureBar.dynamic'

interface Props {
  exposures: PortfolioExposure[]
  accounts: Pick<Account, 'id' | 'label'>[]
}

export default function ExposureClient({ exposures, accounts }: Props) {
  const accountLabel = useMemo(
    () => Object.fromEntries(accounts.map(a => [a.id, a.label ?? a.id])),
    [accounts],
  )

  // Latest per (account_id, symbol)
  const latest = useMemo(() => {
    const map = new Map<string, PortfolioExposure>()
    for (const r of exposures) {
      const key = `${r.account_id}:${r.symbol}`
      const ex = map.get(key)
      if (!ex || r.sampled_at > ex.sampled_at) map.set(key, r)
    }
    return Array.from(map.values())
  }, [exposures])

  // Aggregate by symbol across all accounts
  const bySymbol = useMemo(() => {
    const map = new Map<
      string,
      {
        symbol: string
        net_lots: number
        lots_buy: number
        lots_sell: number
        total_float: number
        accounts: string[]
      }
    >()
    for (const r of latest) {
      const ex = map.get(r.symbol) ?? {
        symbol: r.symbol,
        net_lots: 0,
        lots_buy: 0,
        lots_sell: 0,
        total_float: 0,
        accounts: [],
      }
      ex.net_lots += r.net_lots ?? 0
      ex.lots_buy += r.lots_buy ?? 0
      ex.lots_sell += r.lots_sell ?? 0
      ex.total_float += r.total_floating_profit ?? 0
      if (!ex.accounts.includes(r.account_id)) ex.accounts.push(r.account_id)
      map.set(r.symbol, ex)
    }
    return Array.from(map.values()).sort(
      (a, b) => Math.abs(b.net_lots) - Math.abs(a.net_lots),
    )
  }, [latest])

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Net lots chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">
          Net Lots by Symbol
        </h2>
        <ExposureBar data={bySymbol} />
      </div>

      {/* Summary table */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto scroll-hint-right md:[mask-image:none]">
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider">
            Exposure Detail
          </h2>
        </div>
        <table className="w-full text-sm text-left text-slate-300">
          <thead className="text-xs uppercase text-slate-500 border-b border-slate-800">
            <tr>
              {['Symbol', 'Lots Buy', 'Lots Sell', 'Net Lots', 'Float P/L', 'Accounts'].map(h => (
                <th key={h} className="py-2.5 px-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bySymbol.map(r => (
              <tr key={r.symbol} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                <td className="py-2.5 px-3 sm:px-4 font-medium text-slate-100 whitespace-nowrap">{r.symbol}</td>
                <td className="py-2.5 px-4 font-mono text-blue-400">{fmtNum(r.lots_buy)}</td>
                <td className="py-2.5 px-4 font-mono text-orange-400">{fmtNum(r.lots_sell)}</td>
                <td
                  className={`py-2.5 px-4 font-mono font-bold ${
                    r.net_lots > 0
                      ? 'text-blue-400'
                      : r.net_lots < 0
                        ? 'text-orange-400'
                        : 'text-slate-400'
                  }`}
                >
                  {r.net_lots > 0 ? '+' : ''}
                  {fmtNum(r.net_lots)}
                </td>
                <td className={`py-2.5 px-4 font-mono ${plColor(r.total_float)}`}>
                  {fmtCurrency(r.total_float)}
                </td>
                <td className="py-2.5 px-4 text-slate-500 text-xs">
                  {r.accounts.map(id => accountLabel[id] ?? id).join(', ')}
                </td>
              </tr>
            ))}
            {bySymbol.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-600">
                  No exposure data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
