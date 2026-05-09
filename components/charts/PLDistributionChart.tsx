'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import type { TradeHistory } from '@/lib/supabase'
import { buildBuckets } from '@/lib/buckets'

export default function PLDistributionChart({ trades }: { trades: TradeHistory[] }) {
  const buckets = buildBuckets(trades)

  if (!buckets.length) {
    return (
      <div className="flex items-center justify-center h-[220px] text-slate-600 text-sm">
        No data
      </div>
    )
  }

  const winners = buckets.filter(b => b.positive).reduce((s, b) => s + b.count, 0)
  const losers = buckets.filter(b => !b.positive).reduce((s, b) => s + b.count, 0)
  const ariaLabel = `Profit and loss distribution histogram. ${winners} winning trades, ${losers} losing trades, across ${buckets.length} buckets.`

  return (
    <div role="img" aria-label={ariaLabel}>
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={buckets} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
        <XAxis
          dataKey="label"
          tick={{ fill: '#64748b', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: '#64748b', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <Tooltip
          contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 6 }}
          labelStyle={{ color: '#94a3b8' }}
          itemStyle={{ color: '#e2e8f0' }}
          formatter={(val) => [val ?? 0, 'Trades']}
        />
        <Bar dataKey="count" radius={[2, 2, 0, 0]}>
          {buckets.map((b, i) => (
            <Cell key={i} fill={b.positive ? '#34d399' : '#f87171'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
    </div>
  )
}
