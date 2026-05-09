'use client'
import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'
import type { TradeHistory } from '@/lib/supabase'

interface PLDistributionChartProps {
  trades: TradeHistory[]
}

const PLDistributionChart = dynamic(
  () => import('./PLDistributionChart'),
  {
    ssr: false,
    loading: () => <div className="h-60 animate-pulse bg-slate-800/50 rounded" />,
  },
) as ComponentType<PLDistributionChartProps>

export default PLDistributionChart
