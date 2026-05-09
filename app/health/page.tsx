import { createClient } from '@/lib/supabase-server'
import type { ConnectionHealth, Account } from '@/lib/supabase'

export const revalidate = 30

function timeSince(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

function statusColor(status: string | null): string {
  return status === 'connected' ? 'text-emerald-400' : 'text-red-400'
}

export default async function HealthPage() {
  const supabase = await createClient()

  const [{ data: rawHealths }, { data: rawAccounts }] = await Promise.all([
    supabase
      .from('connection_health')
      .select('*')
      .order('checked_at', { ascending: false })
      .limit(2000),
    supabase.from('accounts').select('*').eq('active', true),
  ])

  const healths: ConnectionHealth[] = rawHealths ?? []
  const accounts: Account[] = rawAccounts ?? []
  const accountMap = new Map(accounts.map(a => [a.id, a]))

  // Latest health per account
  const latestByAccount = new Map<string, ConnectionHealth>()
  for (const h of healths) {
    const existing = latestByAccount.get(h.account_id)
    if (!existing || h.checked_at > existing.checked_at) {
      latestByAccount.set(h.account_id, h)
    }
  }

  const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

  // Per-account 24h stats
  const accountRows = accounts.map(acc => {
    const latest = latestByAccount.get(acc.id)
    const records24h = healths.filter(h => h.account_id === acc.id && h.checked_at >= cutoff24h)
    const total24h = records24h.length
    const connected24h = records24h.filter(h => h.status === 'connected').length
    const errors24h = records24h.filter(h => h.status !== 'connected').length
    const uptime = total24h > 0 ? (connected24h / total24h) * 100 : null
    return { acc, latest, errors24h, uptime }
  })

  // Error log: last 20 with error_message set
  const errorLog = healths
    .filter(h => h.error_message != null)
    .slice(0, 20)

  return (
    <div className="p-3 sm:p-6 space-y-4 sm:space-y-6">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-100">System Health</h1>

      {/* Main health table */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">
          Account Status
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-300">
            <thead>
              <tr className="text-xs uppercase text-slate-500 border-b border-slate-800">
                <th className="py-2 pr-4 font-medium whitespace-nowrap">Account</th>
                <th className="py-2 pr-4 font-medium whitespace-nowrap hidden sm:table-cell">Machine</th>
                <th className="py-2 pr-4 font-medium whitespace-nowrap">Status</th>
                <th className="py-2 pr-4 font-medium whitespace-nowrap hidden sm:table-cell">Latency</th>
                <th className="py-2 pr-4 font-medium whitespace-nowrap">Last Check</th>
                <th className="py-2 pr-4 font-medium whitespace-nowrap hidden md:table-cell">24h Errors</th>
                <th className="py-2 pr-4 font-medium whitespace-nowrap hidden md:table-cell">24h Uptime</th>
              </tr>
            </thead>
            <tbody>
              {accountRows.map(({ acc, latest, errors24h, uptime }) => (
                <tr key={acc.id} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                  <td className="py-2.5 pr-4 font-medium text-slate-100">
                    {acc.label ?? acc.account_number}
                    <div className="text-[11px] text-slate-500 sm:hidden">{acc.machine ?? '—'}</div>
                  </td>
                  <td className="py-2.5 pr-4 text-slate-400 text-xs hidden sm:table-cell">{acc.machine ?? '—'}</td>
                  <td className="py-2.5 pr-4">
                    {latest ? (
                      <span className={`text-xs font-medium ${statusColor(latest.status)}`}>
                        {latest.status ?? 'unknown'}
                      </span>
                    ) : (
                      <span className="text-slate-600 text-xs">no data</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs hidden sm:table-cell">
                    {latest?.latency_ms != null ? `${latest.latency_ms} ms` : '—'}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">
                    {latest ? timeSince(latest.checked_at) : '—'}
                  </td>
                  <td className={`py-2.5 pr-4 font-mono text-xs hidden md:table-cell ${errors24h > 0 ? 'text-red-400' : 'text-slate-400'}`}>
                    {errors24h}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs hidden md:table-cell">
                    {uptime != null ? (
                      <span className={uptime >= 99 ? 'text-emerald-400' : uptime >= 90 ? 'text-amber-400' : 'text-red-400'}>
                        {uptime.toFixed(1)}%
                      </span>
                    ) : '—'}
                  </td>
                </tr>
              ))}
              {accountRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-600">No accounts</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Error log */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">
          Recent Errors
        </h2>
        {errorLog.length === 0 ? (
          <div className="py-6 text-center text-slate-600 text-sm">No errors logged</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-300">
              <thead>
                <tr className="text-xs uppercase text-slate-500 border-b border-slate-800">
                  {['Account', 'Error', 'Time'].map(h => (
                    <th key={h} className="py-2 pr-4 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {errorLog.map(h => {
                  const acc = accountMap.get(h.account_id)
                  return (
                    <tr key={h.id} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                      <td className="py-2.5 pr-4 text-slate-400 text-xs whitespace-nowrap">
                        {acc?.label ?? h.account_id.slice(0, 8)}
                      </td>
                      <td className="py-2.5 pr-4 text-red-400 text-xs max-w-[200px] sm:max-w-md break-words">
                        {h.error_message}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-500 text-xs whitespace-nowrap">
                        {timeSince(h.checked_at)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
