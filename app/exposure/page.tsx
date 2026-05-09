import { createClient } from '@/lib/supabase-server'
import ExposureClient from './ExposureClient'

export const revalidate = 30

export default async function ExposurePage() {
  const supabase = await createClient()

  const [{ data: exposures }, { data: accounts }] = await Promise.all([
    supabase
      .from('portfolio_exposure')
      .select('*')
      .order('sampled_at', { ascending: false })
      .limit(500),
    supabase.from('accounts').select('id, label').eq('active', true),
  ])

  return (
    <div className="p-3 sm:p-6">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-100 mb-4 sm:mb-6">Portfolio Exposure</h1>
      <ExposureClient exposures={exposures ?? []} accounts={accounts ?? []} />
    </div>
  )
}
