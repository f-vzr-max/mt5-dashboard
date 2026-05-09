import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'
import AccountDetailClient from './AccountDetailClient'
import type { AccountDetail30d } from '@/lib/supabase'

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const [
    { data: account, error: accountError },
    { data: latestSnapshots },
    { data: positions },
    { data: alerts },
    { data: detail30dRaw, error: detail30dError },
  ] = await Promise.all([
    supabase.from('accounts').select('*').eq('id', id).single(),
    supabase
      .from('account_snapshots')
      .select('*')
      .eq('account_id', id)
      .order('sampled_at', { ascending: false })
      .limit(1),
    supabase
      .from('positions')
      .select('*')
      .eq('account_id', id)
      .order('floating_profit', { ascending: true }),
    supabase
      .from('alerts')
      .select('*')
      .eq('account_id', id)
      .order('triggered_at', { ascending: false })
      .limit(20),
    supabase.rpc('get_account_detail_30d', { p_account_id: id }),
  ])

  if (!account) {
    console.error('[detail-account-missing]', JSON.stringify({
      id,
      accountError: accountError
        ? {
            code: accountError.code,
            message: accountError.message,
            details: accountError.details,
            hint: accountError.hint,
            name: accountError.name,
            status: (accountError as { status?: number })?.status,
          }
        : null,
      ts: new Date().toISOString(),
    }))
    notFound()
  }

  if (detail30dRaw == null) {
    console.error('[get_account_detail_30d-failed]', JSON.stringify({
      code: detail30dError?.code,
      message: detail30dError?.message,
      details: detail30dError?.details,
      hint: detail30dError?.hint,
      name: detail30dError?.name,
      status: (detail30dError as { status?: number })?.status,
      dataNull: detail30dRaw == null,
      ts: new Date().toISOString(),
    }))
  }

  const detail30d: AccountDetail30d = (detail30dRaw as AccountDetail30d | null) ?? {
    closed_pl_today: 0,
    daily_pnl: [],
    daily_low_floating: [],
  }

  return (
    <AccountDetailClient
      account={account}
      initialLatestSnapshot={latestSnapshots?.[0] ?? null}
      initialPositions={positions ?? []}
      recentAlerts={alerts ?? []}
      detail30d={detail30d}
    />
  )
}
