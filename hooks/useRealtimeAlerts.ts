'use client'
import { useEffect } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase'
import { useAppStore } from '@/lib/store'
import type { Alert } from '@/lib/supabase'

export function useRealtimeAlerts() {
  const increment = useAppStore((s) => s.incrementUnreadAlerts)
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel('global-alerts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerts' },
        (payload) => {
          const alert = payload.new as Alert
          const msg = `[${alert.account_id}] ${alert.alert_type ?? ''}: ${alert.message ?? ''}`
          if (alert.severity === 'critical') toast.error(msg)
          else toast.warning(msg)
          increment()
        })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [increment])
}
