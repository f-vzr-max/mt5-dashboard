import type { DailySummary } from '@/lib/supabase'

export interface AggRow {
  date: string
  trades_closed: number
  win_rate_pct: number | null
  net_pnl: number
  profit_factor: number | null
  max_drawdown_pct: number | null
  account_id: string
}

/**
 * Aggregate per-account daily summaries into a single row per date. Win rate
 * is recomputed as `won / trades` rather than averaging individual rates so
 * accounts with more trades carry more weight. Profit factor is computed
 * from summed gross profit / |gross loss| (returns null when there are no
 * losses). Max drawdown takes the worst account's drawdown for that date.
 */
export function aggregate(summaries: DailySummary[]): AggRow[] {
  const byDate = new Map<string, DailySummary[]>()
  for (const s of summaries) {
    if (!byDate.has(s.date)) byDate.set(s.date, [])
    byDate.get(s.date)!.push(s)
  }

  return Array.from(byDate.entries())
    .map(([date, rows]) => {
      const trades = rows.reduce((s, r) => s + (r.trades_closed ?? 0), 0)
      const won = rows.reduce((s, r) => s + (r.trades_won ?? 0), 0)
      const grossP = rows.reduce((s, r) => s + (r.gross_profit ?? 0), 0)
      const grossL = rows.reduce((s, r) => s + (r.gross_loss ?? 0), 0)
      const netPnl = rows.reduce((s, r) => s + (r.net_pnl ?? 0), 0)
      const maxDD = rows.reduce((max, r) => Math.max(max, r.max_drawdown_pct ?? 0), 0)
      const pfDenom = Math.abs(grossL)
      return {
        date,
        trades_closed: trades,
        win_rate_pct: trades > 0 ? (won / trades) * 100 : null,
        net_pnl: netPnl,
        profit_factor: pfDenom > 0 ? grossP / pfDenom : null,
        max_drawdown_pct: maxDD || null,
        account_id: 'all',
      } satisfies AggRow
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function toAggRow(s: DailySummary): AggRow {
  return {
    date: s.date,
    trades_closed: s.trades_closed ?? 0,
    win_rate_pct: s.win_rate_pct,
    net_pnl: s.net_pnl ?? 0,
    profit_factor: s.profit_factor,
    max_drawdown_pct: s.max_drawdown_pct,
    account_id: s.account_id,
  }
}

export function aggToDailySummary(row: AggRow): DailySummary {
  return {
    id: 0,
    account_id: row.account_id,
    date: row.date,
    trades_closed: row.trades_closed,
    trades_won: null,
    trades_lost: null,
    win_rate_pct: row.win_rate_pct,
    gross_profit: null,
    gross_loss: null,
    net_pnl: row.net_pnl,
    profit_factor: row.profit_factor,
    avg_win: null,
    avg_loss: null,
    max_win: null,
    max_loss: null,
    avg_hold_seconds: null,
    max_drawdown_pct: row.max_drawdown_pct,
  }
}
