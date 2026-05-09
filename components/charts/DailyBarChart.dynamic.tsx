'use client'
import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'
import type { DailySummary } from '@/lib/supabase'

interface DailyBarChartProps {
  data: DailySummary[]
}

const DailyBarChart = dynamic(
  () => import('./DailyBarChart'),
  {
    ssr: false,
    loading: () => <div className="h-60 animate-pulse bg-slate-800/50 rounded" />,
  },
) as ComponentType<DailyBarChartProps>

export default DailyBarChart
