'use client'
import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'

interface ExposureBarProps {
  data: { symbol: string; net_lots: number; lots_buy: number; lots_sell: number }[]
}

const ExposureBar = dynamic(
  () => import('./ExposureBar'),
  {
    ssr: false,
    loading: () => <div className="h-60 animate-pulse bg-slate-800/50 rounded" />,
  },
) as ComponentType<ExposureBarProps>

export default ExposureBar
