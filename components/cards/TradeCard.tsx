import type { TradeHistory } from '@/lib/supabase'
import { fmtCurrency, fmtNum, fmtAge, plColor } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })
}

export default function TradeCard({
  trade,
  accountLabel,
  currency,
}: {
  trade: TradeHistory
  accountLabel: string
  currency: string
}) {
  const t = trade
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-slate-100 truncate">{t.symbol ?? '—'}</span>
          <Badge variant={t.direction === 'buy' ? 'info' : 'warning'}>
            {t.direction?.toUpperCase() ?? '—'}
          </Badge>
        </div>
        <span className={`font-mono text-sm ${plColor(t.net_profit)}`}>
          {fmtCurrency(t.net_profit, currency)}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <div className="flex justify-between"><span className="text-slate-500">Lots</span><span className="font-mono text-slate-300">{fmtNum(t.lots)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Pips</span><span className={`font-mono ${plColor(t.pips)}`}>{t.pips != null ? t.pips.toFixed(1) : '—'}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Open</span><span className="font-mono text-slate-300">{fmtNum(t.open_price, 5)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Last</span><span className="font-mono text-slate-300">{fmtNum(t.last_price, 5)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Opened</span><span className="text-slate-300">{fmtDate(t.open_time)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Closed</span><span className="text-slate-300">{fmtDate(t.closed_at)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Duration</span><span className="text-slate-300">{fmtAge(t.duration_seconds)}</span></div>
        <div className="flex justify-between"><span className="text-slate-500">Magic</span><span className="font-mono text-slate-300">{t.magic ?? '—'}</span></div>
      </div>
      <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-800 truncate">
        {accountLabel}
      </div>
    </div>
  )
}
