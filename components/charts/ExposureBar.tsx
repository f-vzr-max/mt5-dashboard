'use client'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Cell, ResponsiveContainer, ReferenceLine,
} from 'recharts'
import { useMediaQuery } from '@/hooks/useMediaQuery'

interface Props {
  data: { symbol: string; net_lots: number; lots_buy: number; lots_sell: number }[]
}

export default function ExposureBar({ data }: Props) {
  const isDesktop = useMediaQuery('(min-width: 640px)')
  if (!data.length) {
    return (
      <div className="py-8 text-center text-slate-600 text-sm">No exposure data</div>
    )
  }
  const sorted = [...data]
    .sort((a, b) => Math.abs(b.net_lots) - Math.abs(a.net_lots))
    .slice(0, 20)
  const yWidth = isDesktop ? 72 : 56

  const top = sorted[0]
  const ariaLabel = `Net lots by symbol horizontal bar chart, top ${sorted.length} symbols${top ? `, largest exposure ${top.symbol} ${top.net_lots >= 0 ? '+' : ''}${top.net_lots.toFixed(2)} lots` : ''}.`

  return (
    <div role="img" aria-label={ariaLabel}>
    <ResponsiveContainer width="100%" height={Math.max(200, sorted.length * 36)}>
      <BarChart data={sorted} layout="vertical" margin={{ left: 4, right: 16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
        <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} />
        <YAxis
          type="category"
          dataKey="symbol"
          width={yWidth}
          tick={{ fill: '#94a3b8', fontSize: isDesktop ? 12 : 10 }}
        />
        <Tooltip
          contentStyle={{
            background: '#0f172a',
            border: '1px solid #1e293b',
            color: '#f8fafc',
            fontSize: 12,
          }}
          formatter={(v, name) => [Number(v).toFixed(2) + ' lots', String(name)]}
        />
        <ReferenceLine x={0} stroke="#334155" />
        <Bar dataKey="net_lots" radius={[0, 3, 3, 0]}>
          {sorted.map((d, i) => (
            <Cell key={i} fill={d.net_lots >= 0 ? '#3b82f6' : '#f97316'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
    </div>
  )
}
