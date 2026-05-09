import { describe, expect, it } from 'vitest'
import { aggregate, toAggRow } from './aggregate'
import type { DailySummary } from './supabase'

function ds(overrides: Partial<DailySummary> = {}): DailySummary {
  return {
    id: 0,
    account_id: 'a',
    date: '2025-01-01',
    trades_closed: 0,
    trades_won: 0,
    trades_lost: 0,
    win_rate_pct: null,
    gross_profit: 0,
    gross_loss: 0,
    net_pnl: 0,
    profit_factor: null,
    avg_win: null,
    avg_loss: null,
    max_win: null,
    max_loss: null,
    avg_hold_seconds: null,
    max_drawdown_pct: null,
    ...overrides,
  }
}

describe('aggregate', () => {
  it('returns empty array for empty input', () => {
    expect(aggregate([])).toEqual([])
  })

  it('passes a single account through with weighted win rate', () => {
    const rows = aggregate([
      ds({
        account_id: 'a',
        date: '2025-01-01',
        trades_closed: 10,
        trades_won: 6,
        net_pnl: 200,
        gross_profit: 300,
        gross_loss: -100,
        max_drawdown_pct: 5,
      }),
    ])
    expect(rows).toHaveLength(1)
    expect(rows[0].account_id).toBe('all')
    expect(rows[0].trades_closed).toBe(10)
    expect(rows[0].win_rate_pct).toBe(60)
    expect(rows[0].net_pnl).toBe(200)
    expect(rows[0].profit_factor).toBe(3)
    expect(rows[0].max_drawdown_pct).toBe(5)
  })

  it('aggregates two accounts on the same date', () => {
    const rows = aggregate([
      ds({
        account_id: 'a',
        date: '2025-01-01',
        trades_closed: 10,
        trades_won: 6,
        gross_profit: 300,
        gross_loss: -100,
        net_pnl: 200,
        max_drawdown_pct: 3,
      }),
      ds({
        account_id: 'b',
        date: '2025-01-01',
        trades_closed: 5,
        trades_won: 1,
        gross_profit: 50,
        gross_loss: -150,
        net_pnl: -100,
        max_drawdown_pct: 8,
      }),
    ])
    expect(rows).toHaveLength(1)
    const r = rows[0]
    // Sums
    expect(r.trades_closed).toBe(15)
    expect(r.net_pnl).toBe(100)
    // Win rate is weighted: (6 + 1) / (10 + 5) = 46.66...
    expect(r.win_rate_pct).toBeCloseTo((7 / 15) * 100, 5)
    // Profit factor: 350 / 250 = 1.4
    expect(r.profit_factor).toBeCloseTo(350 / 250, 5)
    // Max drawdown is the worst across accounts that day.
    expect(r.max_drawdown_pct).toBe(8)
  })

  it('returns null profit_factor when there are no losses', () => {
    const rows = aggregate([
      ds({
        date: '2025-01-02',
        trades_closed: 5,
        trades_won: 5,
        gross_profit: 500,
        gross_loss: 0,
        net_pnl: 500,
      }),
    ])
    expect(rows[0].profit_factor).toBeNull()
  })

  it('handles null fields gracefully', () => {
    const rows = aggregate([
      ds({ trades_closed: null, trades_won: null, net_pnl: null }),
    ])
    expect(rows[0].trades_closed).toBe(0)
    expect(rows[0].win_rate_pct).toBeNull()
    expect(rows[0].net_pnl).toBe(0)
  })

  it('does not count breakeven trades as wins or losses', () => {
    // The aggregator sums won/lost from the input; a breakeven trade should
    // already be neither in the input. Confirm passthrough doesn't invent.
    const rows = aggregate([
      ds({
        trades_closed: 3,
        trades_won: 1,
        trades_lost: 1,
        // 1 breakeven implied: trades_closed - won - lost === 1
      }),
    ])
    expect(rows[0].trades_closed).toBe(3)
    expect(rows[0].win_rate_pct).toBeCloseTo((1 / 3) * 100, 5)
  })

  it('sorts results by date descending', () => {
    const rows = aggregate([
      ds({ date: '2025-01-01' }),
      ds({ date: '2025-01-03' }),
      ds({ date: '2025-01-02' }),
    ])
    expect(rows.map(r => r.date)).toEqual(['2025-01-03', '2025-01-02', '2025-01-01'])
  })
})

describe('toAggRow', () => {
  it('preserves account_id and coerces nullable counts', () => {
    const row = toAggRow(
      ds({
        account_id: 'b',
        date: '2025-02-01',
        trades_closed: null,
        net_pnl: null,
        win_rate_pct: 42,
      }),
    )
    expect(row.account_id).toBe('b')
    expect(row.trades_closed).toBe(0)
    expect(row.net_pnl).toBe(0)
    expect(row.win_rate_pct).toBe(42)
  })
})
