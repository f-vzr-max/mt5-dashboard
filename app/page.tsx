import { createClient } from '@/lib/supabase-server'
import OverviewClient from './OverviewClient'
import type {
  Account,
  AccountSnapshot,
  ConnectionHealth,
  AccountWithSnapshot,
} from '@/lib/supabase'

export const revalidate = 30

interface OverviewRow {
  account: Account
  latest_snapshot: AccountSnapshot | null
  connection: ConnectionHealth | null
  open_position_count: number | null
  sparkline: { equity: number | null }[]
  closed_pl_today: number | null
  lowest_floating_today: { value: number; at: string } | null
}

interface OverviewPayload {
  accounts: OverviewRow[]
}

export default async function HomePage() {
  const supabase = await createClient()

  // Single round trip: aggregate all overview data server-side via the
  // get_overview() RPC defined in migrations/002_overview_rpc.sql.
  const { data, error } = await supabase.rpc('get_overview')

  if (error || !data) {
    console.error('[get_overview-failed]', JSON.stringify({
      code: error?.code,
      message: error?.message,
      details: error?.details,
      hint: error?.hint,
      name: error?.name,
      status: (error as { status?: number })?.status,
      dataNull: data == null,
      ts: new Date().toISOString(),
    }))
    return <div className="p-3 sm:p-6 text-slate-500">Unable to load overview.</div>
  }

  const payload = data as OverviewPayload
  const rows = payload.accounts ?? []

  if (!rows.length) {
    return <div className="p-3 sm:p-6 text-slate-500">No active accounts configured.</div>
  }

  // closed_pl_today + lowest_floating_today refresh on the existing 30s ISR revalidate (no realtime channel).
  const accountsWithData: AccountWithSnapshot[] = rows.map((r) => ({
    ...r.account,
    latest_snapshot: r.latest_snapshot ?? null,
    connection: r.connection ?? null,
    open_position_count: r.open_position_count ?? 0,
    closed_pl_today: r.closed_pl_today ?? 0,
    lowest_floating_today: r.lowest_floating_today ?? null,
  }))

  const sparklines: Record<string, { equity: number }[]> = {}
  for (const r of rows) {
    sparklines[r.account.id] = (r.sparkline ?? []).map((s) => ({
      equity: s.equity ?? 0,
    }))
  }

  return <OverviewClient accounts={accountsWithData} sparklines={sparklines} />
}
