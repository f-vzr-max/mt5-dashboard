import { createClient } from '@/lib/supabase-server'
import PerformanceClient from './PerformanceClient'

export const revalidate = 30

export default async function PerformancePage() {
  const supabase = await createClient()

  const since90d = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  const [{ data: summaries }, { data: accounts }] = await Promise.all([
    supabase
      .from('daily_summary')
      .select('*')
      .gte('date', since90d)
      .order('date', { ascending: false })
      .limit(200),
    supabase.from('accounts').select('*').eq('active', true),
  ])

  return <PerformanceClient summaries={summaries ?? []} accounts={accounts ?? []} />
}
