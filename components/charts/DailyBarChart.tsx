'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import type { DailySummary } from '@/lib/supabase'

interface ChartRow {
  date: string
  net_pnl: number
  win_rate_pct: number | null
  positive: boolean
}

interface TooltipPayload {
  payload: ChartRow
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: TooltipPayload[]; label?: string }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div style={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 6, padding: '8px 12px' }}>
      <p style={{ color: '#94a3b8', marginBottom: 4, fontSize: 12 }}>{label}</p>
      <p style={{ color: d.positive ? '#34d399' : '#f87171', fontSize: 13 }}>
        P/L: {d.net_pnl >= 0 ? '+' : ''}{d.net_pnl.toFixed(2)}
      </p>
      {d.win_rate_pct != null && (
        <p style={{ color: '#e2e8f0', fontSize: 12 }}>Win rate: {d.win_rate_pct.toFixed(1)}%</p>
      )}
    </div>
  )
}

export default function DailyBarChart({ data }: { data: DailySummary[] }) {
  const rows: ChartRow[] = [...data]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(d => ({
      date: d.date,
      net_pnl: d.net_pnl ?? 0,
      win_rate_pct: d.win_rate_pct,
      positive: (d.net_pnl ?? 0) >= 0,
    }))

  if (!rows.length) {
    return (
      <div className="flex items-center justify-center h-[220px] text-slate-600 text-sm">
        No data
      </div>
    )
  }

  const totalPnl = rows.reduce((s, r) => s + r.net_pnl, 0)
  const winners = rows.filter(r => r.positive).length
  const ariaLabel = `Daily profit and loss bar chart, ${rows.length} days, ${winners} winning days, total net P/L ${totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)}.`

  return (
    <div role="img" aria-label={ariaLabel}>
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={rows} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
        <XAxis
          dataKey="date"
          tick={{ fill: '#64748b', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: '#64748b', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="net_pnl" radius={[2, 2, 0, 0]}>
          {rows.map((r, i) => (
            <Cell key={i} fill={r.positive ? '#34d399' : '#f87171'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
    </div>
  )
}
