import { createClient } from '@/lib/supabase-server'
import AccountsClient from './AccountsClient'
import type {
  Account,
  AccountSnapshot,
  ConnectionHealth,
  AccountWithSnapshot,
} from '@/lib/supabase'

export const revalidate = 30

interface AccountsRow {
  account: Account
  latest_snapshot: AccountSnapshot | null
  connection: ConnectionHealth | null
  open_position_count: number | null
  closed_pl_today: number | null
}

interface AccountsPayload {
  accounts: AccountsRow[]
}

export default async function AccountsPage() {
  const supabase = await createClient()

  // Single round trip via get_accounts_overview() RPC
  // (see migrations/003_accounts_rpc.sql).
  const { data, error } = await supabase.rpc('get_accounts_overview')

  if (error || !data) {
    console.error('[get_accounts_overview-failed]', JSON.stringify({
      code: error?.code,
      message: error?.message,
      details: error?.details,
      hint: error?.hint,
      name: error?.name,
      status: (error as { status?: number })?.status,
      dataNull: data == null,
      ts: new Date().toISOString(),
    }))
    return <div className="p-3 sm:p-6 text-slate-500">Unable to load accounts.</div>
  }

  const payload = data as AccountsPayload
  const rows = payload.accounts ?? []

  if (!rows.length) {
    return <div className="p-3 sm:p-6 text-slate-500">No accounts.</div>
  }

  const accounts: AccountWithSnapshot[] = rows.map((r) => ({
    ...r.account,
    latest_snapshot: r.latest_snapshot ?? null,
    connection: r.connection ?? null,
    open_position_count: r.open_position_count ?? 0,
    closed_pl_today: r.closed_pl_today ?? 0,
  }))

  return <AccountsClient accounts={accounts} />
}
