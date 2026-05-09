'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

interface Props {
  data: { date: string; value: number | null; at?: string | null }[]
  currency?: string
  ariaTitle: string
  showTimeInTooltip?: boolean
}

interface ChartRow {
  date: string
  value: number
  rawValue: number | null
  at: string | null
  positive: boolean
}

interface TooltipPayload {
  payload: ChartRow
}

function fmt(value: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value)
}

function fmtTime(at: string | null): string | null {
  if (!at) return null
  return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function makeTooltip(currency: string, showTimeInTooltip: boolean) {
  return function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: TooltipPayload[]; label?: string }) {
    if (!active || !payload?.length) return null
    const d = payload[0].payload
    const time = showTimeInTooltip ? fmtTime(d.at) : null
    return (
      <div style={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 6, padding: '8px 12px' }}>
        <p style={{ color: '#94a3b8', marginBottom: 4, fontSize: 12 }}>{label}</p>
        {d.rawValue == null ? (
          <p style={{ color: '#94a3b8', fontSize: 13 }}>no data</p>
        ) : (
          <p style={{ color: d.positive ? '#34d399' : '#f87171', fontSize: 13 }}>
            {fmt(d.rawValue, currency)}
          </p>
        )}
        {time && (
          <p style={{ color: '#e2e8f0', fontSize: 12 }}>Time: {time}</p>
        )}
      </div>
    )
  }
}

export default function Daily30dBarChart({ data, currency = 'USD', ariaTitle, showTimeInTooltip = false }: Props) {
  const rows: ChartRow[] = [...data]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(d => {
      const raw = d.value
      const v = raw ?? 0
      return {
        date: d.date,
        value: v,
        rawValue: raw,
        at: d.at ?? null,
        positive: v >= 0,
      }
    })

  if (!rows.length) {
    return (
      <div className="flex items-center justify-center h-[220px] text-slate-600 text-sm">
        No data
      </div>
    )
  }

  const total = rows.reduce((s, r) => s + (r.rawValue ?? 0), 0)
  const ariaLabel = `${ariaTitle}, ${rows.length} days, total ${total >= 0 ? '+' : ''}${total.toFixed(2)}.`

  const Tip = makeTooltip(currency, showTimeInTooltip)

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
          <Tooltip content={<Tip />} />
          <Bar dataKey="value" radius={[2, 2, 0, 0]}>
            {rows.map((r, i) => (
              <Cell key={i} fill={r.positive ? '#34d399' : '#f87171'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
