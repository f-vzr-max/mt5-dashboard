'use client'

import { useState, useEffect, useMemo } from 'react'
import { toast } from 'sonner'
import type { Alert, Account } from '@/lib/supabase'
import { createClient } from '@/lib/supabase'
import { Badge } from '@/components/ui/badge'
import AlertsTable from '@/components/tables/AlertsTable'

type SeverityFilter = 'all' | 'critical' | 'high' | 'medium' | 'low'
type AckFilter = 'all' | 'no' | 'yes'

export default function AlertsClient({
  initialAlerts,
  accounts,
}: {
  initialAlerts: Alert[]
  accounts: Account[]
}) {
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts)
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all')
  const [accountFilter, setAccountFilter] = useState('')
  const [ackFilter, setAckFilter] = useState<AckFilter>('all')

  // Realtime subscription
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel('alerts-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'alerts' },
        payload => {
          setAlerts(prev => [payload.new as Alert, ...prev])
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  // Acknowledge handler — optimistic update, RPC call, revert on failure
  async function handleAcknowledge(id: number) {
    const supabase = createClient()
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a))
    const { error } = await supabase.rpc('acknowledge_alert', { alert_id: id })
    if (error) {
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: false } : a))
      toast.error(error.message || 'Failed to acknowledge alert')
    }
  }

  const filtered = useMemo(() => {
    return alerts.filter(a => {
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false
      if (accountFilter && a.account_id !== accountFilter) return false
      if (ackFilter === 'no' && a.acknowledged) return false
      if (ackFilter === 'yes' && !a.acknowledged) return false
      return true
    })
  }, [alerts, severityFilter, accountFilter, ackFilter])

  // Stats
  const stats = useMemo(() => {
    const total = alerts.length
    const unacked = alerts.filter(a => !a.acknowledged).length
    const critical = alerts.filter(a => a.severity === 'critical').length

    const typeCounts = new Map<string, number>()
    for (const a of alerts) {
      if (a.alert_type) typeCounts.set(a.alert_type, (typeCounts.get(a.alert_type) ?? 0) + 1)
    }
    const topTypes = Array.from(typeCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([t]) => t)

    return { total, unacked, critical, topTypes }
  }, [alerts])

  return (
    <div className="p-3 sm:p-6 space-y-4 sm:space-y-6">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-100">Alerts</h1>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 sm:p-3">
          <div className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider mb-1">Total (7d)</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-100">{stats.total}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 sm:p-3">
          <div className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider mb-1">Unacknowledged</div>
          <div className={`text-lg sm:text-xl font-mono font-bold ${stats.unacked > 0 ? 'text-amber-400' : 'text-slate-100'}`}>
            {stats.unacked}
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 sm:p-3">
          <div className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider mb-1">Critical</div>
          <div className={`text-lg sm:text-xl font-mono font-bold ${stats.critical > 0 ? 'text-red-400' : 'text-slate-100'}`}>
            {stats.critical}
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 sm:p-3">
          <div className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider mb-1">Top Types</div>
          <div className="flex flex-wrap gap-1 mt-1">
            {stats.topTypes.length > 0
              ? stats.topTypes.map(t => <Badge key={t} variant="default">{t}</Badge>)
              : <span className="text-slate-600 text-xs">—</span>
            }
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2 items-center">
        <label htmlFor="alerts-severity" className="sr-only">Severity filter</label>
        <select
          id="alerts-severity"
          value={severityFilter}
          onChange={e => setSeverityFilter(e.target.value as SeverityFilter)}
          className="bg-slate-800 border border-slate-700 text-slate-300 text-sm rounded px-2 py-1.5 min-h-9 flex-1 sm:flex-none"
        >
          <option value="all">All severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <label htmlFor="alerts-account" className="sr-only">Account filter</label>
        <select
          id="alerts-account"
          value={accountFilter}
          onChange={e => setAccountFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 text-slate-300 text-sm rounded px-2 py-1.5 min-h-9 flex-1 sm:flex-none"
        >
          <option value="">All accounts</option>
          {accounts.map(a => (
            <option key={a.id} value={a.id}>{a.label ?? a.account_number}</option>
          ))}
        </select>

        <label htmlFor="alerts-ack" className="sr-only">Acknowledgement filter</label>
        <select
          id="alerts-ack"
          value={ackFilter}
          onChange={e => setAckFilter(e.target.value as AckFilter)}
          className="bg-slate-800 border border-slate-700 text-slate-300 text-sm rounded px-2 py-1.5 min-h-9 flex-1 sm:flex-none"
        >
          <option value="all">All statuses</option>
          <option value="no">Unacknowledged</option>
          <option value="yes">Acknowledged</option>
        </select>
      </div>

      {/* Alerts table */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 sm:p-4">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">
          Live Feed ({filtered.length})
        </h2>
        <AlertsTable alerts={filtered} accounts={accounts} onAcknowledge={handleAcknowledge} />
      </div>
    </div>
  )
}
