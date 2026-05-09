'use client'
import { useRealtimeAlerts } from '@/hooks/useRealtimeAlerts'

export default function AlertToastProvider() {
  useRealtimeAlerts()
  return null
}
