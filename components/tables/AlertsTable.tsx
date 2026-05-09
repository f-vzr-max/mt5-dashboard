import type { Alert, Account } from '@/lib/supabase'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { fmtNum } from '@/lib/utils'

function severityVariant(severity: string | null): 'error' | 'warning' | 'info' | 'default' {
  switch (severity) {
    case 'critical':
    case 'high': return 'error'
    case 'medium': return 'warning'
    case 'low': return 'info'
    default: return 'default'
  }
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export default function AlertsTable({
  alerts,
  accounts,
  onAcknowledge,
}: {
  alerts: Alert[]
  accounts: Account[]
  onAcknowledge: (id: number) => void
}) {
  const accountMap = new Map(accounts.map(a => [a.id, a.label ?? a.account_number.toString()]))

  if (!alerts.length) {
    return (
      <div className="py-8 text-center text-slate-600 text-sm">No alerts</div>
    )
  }

  return (
    <>
      {/* Mobile: card stack */}
      <div className="md:hidden space-y-2">
        {alerts.map(a => (
          <div key={a.id} className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                <Badge variant={severityVariant(a.severity)}>{a.severity ?? '—'}</Badge>
                <span className="text-xs text-slate-400">{a.alert_type ?? '—'}</span>
              </div>
              {a.acknowledged ? (
                <span className="text-emerald-400 text-xs whitespace-nowrap">Acked</span>
              ) : (
                <Button variant="outline" size="md" onClick={() => onAcknowledge(a.id)}>
                  Ack
                </Button>
              )}
            </div>
            <div className="text-sm text-slate-200 break-words">{a.message ?? '—'}</div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-800">
              <span className="truncate">{accountMap.get(a.account_id) ?? a.account_id.slice(0, 8)}</span>
              <span className="whitespace-nowrap ml-2">{fmtTime(a.triggered_at)}</span>
            </div>
            {(a.value != null || a.threshold != null) && (
              <div className="flex gap-3 text-[11px] text-slate-500 font-mono">
                <span>val: {fmtNum(a.value)}</span>
                <span>thr: {fmtNum(a.threshold)}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Desktop: full table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-300">
          <thead>
            <tr className="text-xs uppercase text-slate-500 border-b border-slate-800">
              {['Severity', 'Type', 'Account', 'Message', 'Value', 'Threshold', 'Time', 'Status'].map(h => (
                <th key={h} className="py-2 pr-4 font-medium whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {alerts.map(a => (
              <tr key={a.id} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                <td className="py-2.5 pr-4">
                  <Badge variant={severityVariant(a.severity)}>{a.severity ?? '—'}</Badge>
                </td>
                <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">{a.alert_type ?? '—'}</td>
                <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">
                  {accountMap.get(a.account_id) ?? a.account_id.slice(0, 8)}
                </td>
                <td className="py-2.5 pr-4 text-slate-300 max-w-xs truncate">{a.message ?? '—'}</td>
                <td className="py-2.5 pr-4 font-mono text-xs">{fmtNum(a.value)}</td>
                <td className="py-2.5 pr-4 font-mono text-xs">{fmtNum(a.threshold)}</td>
                <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">{fmtTime(a.triggered_at)}</td>
                <td className="py-2.5 pr-4">
                  {a.acknowledged ? (
                    <span className="text-emerald-400 text-xs">Acked</span>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => onAcknowledge(a.id)}>
                      Ack
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
