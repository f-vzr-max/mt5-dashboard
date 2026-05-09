'use client'
import { memo, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import type { AccountWithSnapshot } from '@/lib/supabase'
import { fmtCurrency, fmtPct, plColor, marginColor } from '@/lib/utils'
import SparklineChart from '@/components/charts/SparklineChart'

interface Props {
  account: AccountWithSnapshot
  recentSnapshots?: { equity: number }[]
}

function connectionDot(status: string | null | undefined): string {
  if (status === 'connected') return 'bg-emerald-400'
  if (status === 'error' || status === 'timeout') return 'bg-red-400'
  return 'bg-amber-400'
}

function AccountCard({ account, recentSnapshots = [] }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const snap = account.latest_snapshot
  const conn = account.connection
  const floatingPL = snap?.floating_pl ?? null
  const marginPct = snap?.margin_level_pct ?? null
  const drawdown = snap?.drawdown_from_peak_pct ?? null
  const currency = account.currency ?? 'USD'
  const closedPlToday = account.closed_pl_today ?? 0
  const lowestFloating = account.lowest_floating_today ?? null
  const lowAtLabel = lowestFloating
    ? new Date(lowestFloating.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '—'
  const lowAtTitle = lowestFloating
    ? fmtCurrency(lowestFloating.value, currency)
    : undefined

  const href = `/details/${account.id}`
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    startTransition(() => router.push(href))
  }

  return (
    <a href={href} onClick={onClick} aria-busy={isPending} className="block relative">
      <div
        className={`bg-slate-900 border border-slate-800 rounded-lg p-4 hover:border-slate-700 transition-colors cursor-pointer ${isPending ? 'ring-2 ring-blue-500 bg-slate-800' : ''}`}
      >
        {isPending && (
          <Loader2 className="absolute top-2 right-2 animate-spin text-blue-300" size={16} />
        )}
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="font-medium text-slate-100 text-sm">{account.label ?? account.id}</div>
            <div className="text-xs text-slate-500 mt-0.5">
              {account.machine ?? ''} · #{account.account_number}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${connectionDot(conn?.status)}`} />
            <span className="text-xs text-slate-500">
              {conn?.latency_ms != null ? `${conn.latency_ms}ms` : ''}
            </span>
          </div>
        </div>

        <div className="flex items-end justify-between mb-3">
          <div>
            <div className="text-xs text-slate-500 mb-0.5">Equity</div>
            <div className="text-lg font-bold font-mono text-slate-100">
              {fmtCurrency(snap?.equity ?? null, account.currency ?? 'USD')}
            </div>
          </div>
          <SparklineChart
            data={recentSnapshots}
            color={floatingPL != null && floatingPL >= 0 ? '#10b981' : '#ef4444'}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-slate-500">Float P/L </span>
            <span className={`font-mono ${plColor(floatingPL)}`}>
              {fmtCurrency(floatingPL, currency)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Margin </span>
            <span className={`font-mono ${marginColor(marginPct)}`}>{fmtPct(marginPct)}</span>
          </div>
          <div>
            <span className="text-slate-500">Positions </span>
            <span className="font-mono text-slate-300">{account.open_position_count}</span>
          </div>
          <div>
            <span className="text-slate-500">Lots </span>
            <span className="font-mono text-slate-300">
              {snap?.total_lots != null ? snap.total_lots.toFixed(2) : '—'}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Today P/L </span>
            <span className={`font-mono ${plColor(closedPlToday)}`}>
              {fmtCurrency(closedPlToday, currency)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Low at </span>
            <span className="font-mono text-slate-300" title={lowAtTitle}>
              {lowAtLabel}
            </span>
          </div>
        </div>

        {drawdown != null && drawdown > 1 && (
          <div className="mt-2 pt-2 border-t border-slate-800">
            <span className="text-xs text-red-400">Peak DD: {fmtPct(drawdown)}</span>
          </div>
        )}
      </div>
    </a>
  )
}

function arePropsEqual(prev: Props, next: Props): boolean {
  if (prev.account.id !== next.account.id) return false

  const a = prev.account
  const b = next.account
  if (a.label !== b.label) return false
  if (a.account_number !== b.account_number) return false
  if (a.machine !== b.machine) return false
  if (a.currency !== b.currency) return false
  if (a.open_position_count !== b.open_position_count) return false
  if ((a.closed_pl_today ?? 0) !== (b.closed_pl_today ?? 0)) return false

  const la = a.lowest_floating_today ?? null
  const lb = b.lowest_floating_today ?? null
  if ((la === null) !== (lb === null)) return false
  if (la && lb) {
    if (la.value !== lb.value) return false
    if (la.at !== lb.at) return false
  }

  const sa = a.latest_snapshot ?? null
  const sb = b.latest_snapshot ?? null
  if ((sa === null) !== (sb === null)) return false
  if (sa && sb) {
    if (sa.id !== sb.id) return false
    if (sa.equity !== sb.equity) return false
    if (sa.floating_pl !== sb.floating_pl) return false
    if (sa.margin_level_pct !== sb.margin_level_pct) return false
    if (sa.drawdown_from_peak_pct !== sb.drawdown_from_peak_pct) return false
    if (sa.total_lots !== sb.total_lots) return false
  }

  const ca = a.connection ?? null
  const cb = b.connection ?? null
  if ((ca === null) !== (cb === null)) return false
  if (ca && cb) {
    if (ca.status !== cb.status) return false
    if (ca.latency_ms !== cb.latency_ms) return false
  }

  // Sparkline reference equality is enough — parent only swaps the array
  // when new data actually arrives.
  if (prev.recentSnapshots !== next.recentSnapshots) return false

  return true
}

export default memo(AccountCard, arePropsEqual)
