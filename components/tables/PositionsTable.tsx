import type { Position } from '@/lib/supabase'
import { fmtCurrency, fmtNum, fmtAge, plColor } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import PositionCard from '@/components/cards/PositionCard'

const HEADERS = ['Ticket', 'Symbol', 'Dir', 'Lots', 'Open', 'Current', 'Float P/L', 'Net P/L', 'Pips', 'Age', 'Magic']

export default function PositionsTable({
  positions,
  currency = 'USD',
}: {
  positions: Position[]
  currency?: string
}) {
  if (!positions.length) {
    return (
      <div className="py-8 text-center text-slate-600 text-sm">No open positions</div>
    )
  }
  return (
    <>
      {/* Mobile cards */}
      <div className="md:hidden space-y-2">
        {positions.map(p => (
          <PositionCard key={p.id} position={p} currency={currency} />
        ))}
      </div>
      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-300">
          <thead>
            <tr className="text-xs uppercase text-slate-500 border-b border-slate-800">
              {HEADERS.map(h => (
                <th key={h} className="py-2 pr-4 font-medium whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {positions.map(p => (
              <tr key={p.id} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                <td className="py-2.5 pr-4 font-mono text-slate-400 text-xs">{p.ticket}</td>
                <td className="py-2.5 pr-4 font-medium text-slate-100">{p.symbol ?? '—'}</td>
                <td className="py-2.5 pr-4">
                  <Badge variant={p.direction === 'buy' ? 'info' : 'warning'}>
                    {p.direction?.toUpperCase() ?? '—'}
                  </Badge>
                </td>
                <td className="py-2.5 pr-4 font-mono">{fmtNum(p.lots)}</td>
                <td className="py-2.5 pr-4 font-mono text-slate-400">{fmtNum(p.open_price, 5)}</td>
                <td className="py-2.5 pr-4 font-mono">{fmtNum(p.current_price, 5)}</td>
                <td className={`py-2.5 pr-4 font-mono ${plColor(p.floating_profit)}`}>
                  {fmtCurrency(p.floating_profit, currency)}
                </td>
                <td className={`py-2.5 pr-4 font-mono ${plColor(p.net_profit)}`}>
                  {fmtCurrency(p.net_profit, currency)}
                </td>
                <td className={`py-2.5 pr-4 font-mono ${plColor(p.pips)}`}>
                  {p.pips != null ? p.pips.toFixed(1) : '—'}
                </td>
                <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">
                  {fmtAge(p.duration_seconds)}
                </td>
                <td className="py-2.5 pr-4 font-mono text-slate-400 text-xs">{p.magic ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
