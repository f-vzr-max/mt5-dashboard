import type { MagicPerformance } from '@/lib/supabase'

export interface EAHistoryRow {
  magic: number | null
  account_id: string
  net_profit: number | null
  pips: number | null
  duration_seconds: number | null
  closed_at: string | null
  symbol: string | null
  direction: string | null
}

export interface EAHistoryAggregate {
  magic: number
  trades: number
  winRate: number
  netPnl: number
  avgPips: number
  avgHold: number
}

/**
 * Pick the latest live row per (account_id, magic). Compares ISO 8601
 * timestamp strings via `>` which is correct lexicographically for that
 * format.
 */
export function latestLive(rows: MagicPerformance[]): MagicPerformance[] {
  const map = new Map<string, MagicPerformance>()
  for (const row of rows) {
    const key = `${row.account_id}:${row.magic}`
    const ex = map.get(key)
    if (!ex || row.sampled_at > ex.sampled_at) map.set(key, row)
  }
  return Array.from(map.values()).sort(
    (a, b) => (b.total_net_profit ?? 0) - (a.total_net_profit ?? 0),
  )
}

/**
 * Aggregate closed trades by magic number. Trades with no magic are
 * skipped. When `accountId` is provided, restricts to that account.
 * Sorts by net P/L descending so the most profitable EA appears first.
 *
 * "Wins" are net_profit > 0 only — breakeven (== 0) trades count toward
 * neither wins nor losses for win-rate purposes, matching how MT5 reports
 * them.
 */
export function historyByMagic(
  rows: EAHistoryRow[],
  accountId?: string,
): EAHistoryAggregate[] {
  const map = new Map<
    number,
    { trades: number; wins: number; netPnl: number; totalPips: number; totalDuration: number }
  >()
  for (const row of rows) {
    if (row.magic == null) continue
    if (accountId && row.account_id !== accountId) continue
    const ex = map.get(row.magic) ?? {
      trades: 0,
      wins: 0,
      netPnl: 0,
      totalPips: 0,
      totalDuration: 0,
    }
    ex.trades++
    if ((row.net_profit ?? 0) > 0) ex.wins++
    ex.netPnl += row.net_profit ?? 0
    ex.totalPips += row.pips ?? 0
    ex.totalDuration += row.duration_seconds ?? 0
    map.set(row.magic, ex)
  }
  return Array.from(map.entries())
    .map(([magic, s]) => ({
      magic,
      trades: s.trades,
      winRate: s.trades > 0 ? (s.wins / s.trades) * 100 : 0,
      netPnl: s.netPnl,
      avgPips: s.trades > 0 ? s.totalPips / s.trades : 0,
      avgHold: s.trades > 0 ? Math.round(s.totalDuration / s.trades) : 0,
    }))
    .sort((a, b) => b.netPnl - a.netPnl)
}
