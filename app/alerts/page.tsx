import { createClient } from '@/lib/supabase-server'
import AlertsClient from './AlertsClient'

export const revalidate = 30

export default async function AlertsPage() {
  const supabase = await createClient()

  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const [{ data: alerts }, { data: accounts }] = await Promise.all([
    supabase
      .from('alerts')
      .select('*')
      .gte('triggered_at', since7d)
      .order('triggered_at', { ascending: false })
      .limit(500),
    supabase.from('accounts').select('*').eq('active', true),
  ])

  return <AlertsClient initialAlerts={alerts ?? []} accounts={accounts ?? []} />
}
