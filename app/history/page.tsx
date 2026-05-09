import { createClient } from '@/lib/supabase-server'
import HistoryClient from './HistoryClient'

export const revalidate = 30

const PAGE_SIZE = 500

function parseOffset(value: string | string[] | undefined): number {
  if (typeof value !== 'string') return 0
  const n = Number.parseInt(value, 10)
  if (!Number.isFinite(n) || n < 0) return 0
  return n
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ offset?: string }>
}) {
  const { offset: offsetParam } = await searchParams
  const offset = parseOffset(offsetParam)
  const limit = PAGE_SIZE
  const supabase = await createClient()

  const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  const [tradesRes, accountsRes] = await Promise.all([
    supabase
      .from('trade_history')
      .select('*', { count: 'exact' })
      .gte('closed_at', since30d)
      .order('closed_at', { ascending: false })
      .range(offset, offset + limit - 1),
    supabase.from('accounts').select('*').eq('active', true),
  ])

  const trades = tradesRes.data ?? []
  const accounts = accountsRes.data ?? []
  const total = tradesRes.count ?? trades.length

  return (
    <HistoryClient
      trades={trades}
      accounts={accounts}
      offset={offset}
      limit={limit}
      total={total}
    />
  )
}
