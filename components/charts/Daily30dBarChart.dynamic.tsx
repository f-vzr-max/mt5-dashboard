'use client'
import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'

interface Daily30dBarChartProps {
  data: { date: string; value: number | null; at?: string | null }[]
  currency?: string
  ariaTitle: string
  showTimeInTooltip?: boolean
}

const Daily30dBarChart = dynamic(
  () => import('./Daily30dBarChart'),
  {
    ssr: false,
    loading: () => <div className="h-60 animate-pulse bg-slate-800/50 rounded" />,
  },
) as ComponentType<Daily30dBarChartProps>

export default Daily30dBarChart
