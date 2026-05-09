import type { Position } from '@/lib/supabase'
import { fmtCurrency, fmtNum, fmtAge, plColor } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

export default function PositionCard({ position, currency = 'USD' }: { position: Position; currency?: string }) {
  const p = position
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-slate-100 truncate">{p.symbol ?? '—'}</span>
          <Badge variant={p.direction === 'buy' ? 'info' : 'warning'}>
            {p.direction?.toUpperCase() ?? '—'}
          </Badge>
        </div>
        <span className={`font-mono text-sm ${plColor(p.floating_profit)}`}>
          {fmtCurrency(p.floating_profit, currency)}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <div className="flex justify-between"><span className="text-slate-500">Lots</span><span className="font-mono text-slate-300">{fmtNum(p.lots)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Net P/L</span><span className={`font-mono ${plColor(p.net_profit)}`}>{fmtCurrency(p.net_profit, currency)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Open</span><span className="font-mono text-slate-300">{fmtNum(p.open_price, 5)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Pips</span><span className={`font-mono ${plColor(p.pips)}`}>{p.pips != null ? p.pips.toFixed(1) : '—'}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Current</span><span className="font-mono text-slate-300">{fmtNum(p.current_price, 5)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Age</span><span className="text-slate-300">{fmtAge(p.duration_seconds)}</span></div>
      </div>
      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-800">
        <span className="font-mono">#{p.ticket}</span>
        <span>Magic {p.magic ?? '—'}</span>
      </div>
    </div>
  )
}
