'use client'

import { useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { TradeHistory, Account } from '@/lib/supabase'
import { fmtCurrency, fmtNum, fmtAge, plColor } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import TradeCard from '@/components/cards/TradeCard'

const HEADERS = [
  'Account',
  'Symbol',
  'Dir',
  'Lots',
  'Open Price',
  'Last Price',
  'Opened',
  'Closed',
  'Duration',
  'Net P/L',
  'Pips',
  'Magic',
]
const VIRTUAL_THRESHOLD = 200
const ROW_HEIGHT = 41 // py-2.5 (20px) + content (~21px)
const VIEWPORT_HEIGHT = 600

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: '2-digit',
  })
}

interface RowProps {
  trade: TradeHistory
  accountLabel: string
}

function TradeRowCells({ trade: t, accountLabel }: RowProps) {
  return (
    <>
      <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">{accountLabel}</td>
      <td className="py-2.5 pr-4 font-medium text-slate-100">{t.symbol ?? '—'}</td>
      <td className="py-2.5 pr-4">
        <Badge variant={t.direction === 'buy' ? 'info' : 'warning'}>
          {t.direction?.toUpperCase() ?? '—'}
        </Badge>
      </td>
      <td className="py-2.5 pr-4 font-mono">{fmtNum(t.lots)}</td>
      <td className="py-2.5 pr-4 font-mono text-slate-400">{fmtNum(t.open_price, 5)}</td>
      <td className="py-2.5 pr-4 font-mono">{fmtNum(t.last_price, 5)}</td>
      <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">
        {fmtDate(t.open_time)}
      </td>
      <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">
        {fmtDate(t.closed_at)}
      </td>
      <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">
        {fmtAge(t.duration_seconds)}
      </td>
      <td className={`py-2.5 pr-4 font-mono ${plColor(t.net_profit)}`}>{fmtCurrency(t.net_profit)}</td>
      <td className={`py-2.5 pr-4 font-mono ${plColor(t.pips)}`}>
        {t.pips != null ? t.pips.toFixed(1) : '—'}
      </td>
      <td className="py-2.5 pr-4 font-mono text-slate-400 text-xs">{t.magic ?? '—'}</td>
    </>
  )
}

interface DesktopTableProps {
  trades: TradeHistory[]
  accountMap: Map<string, string>
}

function PlainTable({ trades, accountMap }: DesktopTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left text-slate-300">
        <thead>
          <tr className="text-xs uppercase text-slate-500 border-b border-slate-800">
            {HEADERS.map((h) => (
              <th key={h} className="py-2 pr-4 font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => (
            <tr key={t.id} className="border-b border-slate-800/50 hover:bg-slate-800/20">
              <TradeRowCells
                trade={t}
                accountLabel={accountMap.get(t.account_id) ?? t.account_id.slice(0, 8)}
              />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function VirtualTable({ trades, accountMap }: DesktopTableProps) {
  const parentRef = useRef<HTMLDivElement>(null)
  const virtualizer = useVirtualizer({
    count: trades.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
  })

  const items = virtualizer.getVirtualItems()
  const totalSize = virtualizer.getTotalSize()
  const paddingTop = items.length > 0 ? items[0].start : 0
  const paddingBottom = items.length > 0 ? totalSize - items[items.length - 1].end : 0

  return (
    <div
      ref={parentRef}
      className="overflow-auto"
      style={{ height: VIEWPORT_HEIGHT, contain: 'strict' }}
    >
      <table className="w-full text-sm text-left text-slate-300">
        <thead className="sticky top-0 bg-slate-900 z-10">
          <tr className="text-xs uppercase text-slate-500 border-b border-slate-800">
            {HEADERS.map((h) => (
              <th key={h} className="py-2 pr-4 font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {paddingTop > 0 && (
            <tr aria-hidden="true">
              <td colSpan={HEADERS.length} style={{ height: paddingTop, padding: 0 }} />
            </tr>
          )}
          {items.map((vRow) => {
            const t = trades[vRow.index]
            return (
              <tr
                key={t.id}
                data-index={vRow.index}
                className="border-b border-slate-800/50 hover:bg-slate-800/20"
                style={{ height: ROW_HEIGHT }}
              >
                <TradeRowCells
                  trade={t}
                  accountLabel={accountMap.get(t.account_id) ?? t.account_id.slice(0, 8)}
                />
              </tr>
            )
          })}
          {paddingBottom > 0 && (
            <tr aria-hidden="true">
              <td colSpan={HEADERS.length} style={{ height: paddingBottom, padding: 0 }} />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export default function TradeTable({
  trades,
  accounts,
}: {
  trades: TradeHistory[]
  accounts: Account[]
}) {
  const accountMap = new Map(accounts.map((a) => [a.id, a.label ?? a.account_number.toString()]))
  const currencyByAccount = new Map(accounts.map((a) => [a.id, a.currency ?? 'USD']))

  if (!trades.length) {
    return <div className="py-8 text-center text-slate-600 text-sm">No trades</div>
  }

  return (
    <>
      {/* Mobile cards */}
      <div className="md:hidden space-y-2">
        {trades.map((t) => (
          <TradeCard
            key={t.id}
            trade={t}
            accountLabel={accountMap.get(t.account_id) ?? t.account_id.slice(0, 8)}
            currency={currencyByAccount.get(t.account_id) ?? 'USD'}
          />
        ))}
      </div>
      {/* Desktop table */}
      <div className="hidden md:block">
        {trades.length > VIRTUAL_THRESHOLD ? (
          <VirtualTable trades={trades} accountMap={accountMap} />
        ) : (
          <PlainTable trades={trades} accountMap={accountMap} />
        )}
      </div>
    </>
  )
}
