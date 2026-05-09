'use client'
import {
  ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import type { AccountSnapshot } from '@/lib/supabase'

interface DataPoint {
  time: string
  equity: number
  balance: number
  drawdownAmount: number
}

function buildData(snapshots: AccountSnapshot[]): DataPoint[] {
  return snapshots.map(s => {
    const equity = s.equity ?? 0
    const balance = s.balance ?? 0
    const peak = s.peak_equity_session ?? equity
    return {
      time: new Date(s.sampled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      equity,
      balance,
      drawdownAmount: Math.max(0, peak - equity),
    }
  })
}

const tooltipStyle = {
  background: '#0f172a',
  border: '1px solid #1e293b',
  color: '#f8fafc',
  fontSize: 12,
}

export default function EquityChart({
  snapshots,
  currency = 'USD',
}: {
  snapshots: AccountSnapshot[]
  currency?: string
}) {
  const data = buildData(snapshots)
  if (!data.length) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-600 text-sm">
        No data
      </div>
    )
  }
  const last = data[data.length - 1]
  const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 })
  const ariaLabel = `Equity curve, ${data.length} samples, current equity ${fmt.format(last.equity)}, current drawdown ${fmt.format(last.drawdownAmount)}.`
  return (
    <div role="img" aria-label={ariaLabel}>
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis
          dataKey="time"
          tick={{ fill: '#64748b', fontSize: 11 }}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: '#64748b', fontSize: 11 }}
          width={72}
          tickFormatter={v =>
            new Intl.NumberFormat('en-US', { notation: 'compact', currency }).format(v as number)
          }
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(value, name) => [
            new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency,
              minimumFractionDigits: 2,
            }).format(Number(value)),
            String(name) === 'drawdownAmount'
              ? 'Drawdown'
              : String(name).charAt(0).toUpperCase() + String(name).slice(1),
          ]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
        <Area
          type="monotone"
          dataKey="drawdownAmount"
          fill="#ef444420"
          stroke="transparent"
          name="Drawdown"
        />
        <Line
          type="monotone"
          dataKey="balance"
          stroke="#6366f1"
          strokeWidth={1.5}
          strokeDasharray="5 5"
          dot={false}
          name="Balance"
        />
        <Line
          type="monotone"
          dataKey="equity"
          stroke="#3b82f6"
          strokeWidth={2}
          dot={false}
          name="Equity"
        />
      </ComposedChart>
    </ResponsiveContainer>
    </div>
  )
}
