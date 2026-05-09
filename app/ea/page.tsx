import { createClient } from '@/lib/supabase-server'
import EAClient from './EAClient'

export const revalidate = 30

export default async function EAPage() {
  const supabase = await createClient()

  const [{ data: liveData }, { data: historyData }, { data: accounts }] = await Promise.all([
    supabase
      .from('magic_performance')
      .select('*')
      .order('sampled_at', { ascending: false })
      .limit(2000),
    supabase
      .from('trade_history')
      .select('magic, account_id, net_profit, pips, duration_seconds, closed_at, symbol, direction')
      .gte('closed_at', new Date(Date.now() - 30 * 86400_000).toISOString())
      .order('closed_at', { ascending: false }),
    supabase.from('accounts').select('id, label, machine').eq('active', true),
  ])

  return (
    <div className="p-3 sm:p-6">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-100 mb-4 sm:mb-6">EA / Magic Performance</h1>
      <EAClient
        liveData={liveData ?? []}
        historyData={historyData ?? []}
        accounts={accounts ?? []}
      />
    </div>
  )
}
