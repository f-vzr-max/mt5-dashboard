'use client'
import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'
import type { AccountSnapshot } from '@/lib/supabase'

interface EquityChartProps {
  snapshots: AccountSnapshot[]
  currency?: string
}

const EquityChart = dynamic(
  () => import('./EquityChart'),
  {
    ssr: false,
    loading: () => <div className="h-60 animate-pulse bg-slate-800/50 rounded" />,
  },
) as ComponentType<EquityChartProps>

export default EquityChart
