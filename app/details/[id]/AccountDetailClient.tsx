'use client'
import { useState, useEffect } from 'react'
import type { Account, AccountSnapshot, Position, Alert, AccountDetail30d } from '@/lib/supabase'
import { createClient } from '@/lib/supabase'
import { fmtCurrency, fmtPct, plColor, marginColor, fmtTimeAgo } from '@/lib/utils'
import Daily30dBarChart from '@/components/charts/Daily30dBarChart.dynamic'
import PositionsTable from '@/components/tables/PositionsTable'
import KpiTile from '@/components/cards/KpiTile'
import { Badge } from '@/components/ui/badge'

export default function AccountDetailClient({
  account,
  initialLatestSnapshot,
  initialPositions,
  recentAlerts,
  detail30d,
}: {
  account: Account
  initialLatestSnapshot: AccountSnapshot | null
  initialPositions: Position[]
  recentAlerts: Alert[]
  detail30d: AccountDetail30d
}) {
  const [latest, setLatest] = useState<AccountSnapshot | null>(initialLatestSnapshot)
  const [positions, setPositions] = useState(initialPositions)

  // Persist for the "Details" nav entry's last-viewed shortcut.
  useEffect(() => {
    try { localStorage.setItem('lastDetailsId', account.id) } catch {}
  }, [account.id])

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`account-detail-${account.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'account_snapshots',
          filter: `account_id=eq.${account.id}`,
        },
        payload => setLatest(payload.new as AccountSnapshot)
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'positions',
          filter: `account_id=eq.${account.id}`,
        },
        payload => {
          const pos = payload.new as Position
          setPositions(prev => {
            const filtered = prev.filter(p => p.ticket !== pos.ticket)
            return [...filtered, pos].sort(
              (a, b) => (a.floating_profit ?? 0) - (b.floating_profit ?? 0)
            )
          })
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'positions',
          filter: `account_id=eq.${account.id}`,
        },
        payload => {
          const pos = payload.new as Position
          setPositions(prev =>
            prev
              .map(p => (p.id === pos.id ? pos : p))
              .sort((a, b) => (a.floating_profit ?? 0) - (b.floating_profit ?? 0))
          )
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'positions',
          filter: `account_id=eq.${account.id}`,
        },
        payload =>
          setPositions(prev => prev.filter(p => p.id !== (payload.old as Position).id))
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [account.id])

  const currency = account.currency ?? 'USD'

  return (
    <div className="p-3 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 truncate">
            {account.label ?? account.id}
          </h1>
          <div className="text-xs sm:text-sm text-slate-500 mt-1 truncate">
            #{account.account_number} · {account.broker ?? ''} · {account.server ?? ''} ·{' '}
            {account.leverage}x · {account.trade_mode ?? ''}
          </div>
        </div>
        <div className="text-xs text-slate-500 whitespace-nowrap">{fmtTimeAgo(latest?.sampled_at)}</div>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
        <KpiTile
          label="Equity"
          value={fmtCurrency(latest?.equity ?? null, currency)}
        />
        <KpiTile
          label="Balance"
          value={fmtCurrency(latest?.balance ?? null, currency)}
        />
        <KpiTile
          label="Float P/L"
          value={fmtCurrency(latest?.floating_pl ?? null, currency)}
          valueClass={plColor(latest?.floating_pl ?? null)}
        />
        <KpiTile
          label="Today P/L"
          value={fmtCurrency(detail30d.closed_pl_today ?? 0, currency)}
          valueClass={plColor(detail30d.closed_pl_today ?? 0)}
        />
        <KpiTile
          label="Free Margin"
          value={fmtCurrency(latest?.free_margin ?? null, currency)}
        />
        <KpiTile
          label="Margin Level"
          value={fmtPct(latest?.margin_level_pct ?? null)}
          valueClass={marginColor(latest?.margin_level_pct ?? null)}
        />
        <KpiTile
          label="Peak Drawdown"
          value={fmtPct(latest?.drawdown_from_peak_pct ?? null)}
          valueClass={
            (latest?.drawdown_from_peak_pct ?? 0) > 5 ? 'text-red-400' : 'text-slate-100'
          }
        />
      </div>

      {/* 30d charts */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">30d Closed P/L</h2>
        <Daily30dBarChart
          data={detail30d.daily_pnl.map(r => ({ date: r.date, value: r.net_pnl }))}
          currency={currency}
          ariaTitle="30 day daily closed P/L"
        />
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">30d Lowest Floating P/L</h2>
        <Daily30dBarChart
          data={detail30d.daily_low_floating.map(r => ({ date: r.date, value: r.value, at: r.at }))}
          currency={currency}
          ariaTitle="30 day daily lowest floating P/L"
          showTimeInTooltip
        />
      </div>

      {/* Open positions */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">
          Open Positions ({positions.length})
        </h2>
        <PositionsTable positions={positions} currency={currency} />
      </div>

      {/* Recent alerts */}
      {recentAlerts.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
          <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">
            Recent Alerts
          </h2>
          <div className="space-y-2">
            {recentAlerts.map(a => (
              <div key={a.id} className="flex items-center gap-3 text-sm">
                <Badge variant={a.severity === 'critical' ? 'error' : 'warning'}>
                  {a.severity}
                </Badge>
                <span className="text-slate-400 text-xs">{a.alert_type}</span>
                <span className="text-slate-300 flex-1">{a.message}</span>
                <span className="text-slate-600 text-xs">{fmtTimeAgo(a.triggered_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
