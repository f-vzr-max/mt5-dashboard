import { describe, expect, it } from 'vitest'
import { latestLive, historyByMagic, type EAHistoryRow } from './eaAggregation'
import type { MagicPerformance } from './supabase'

function mp(overrides: Partial<MagicPerformance> = {}): MagicPerformance {
  return {
    id: 0,
    account_id: 'a',
    magic: 100,
    position_count: 1,
    total_lots: 0.1,
    total_floating_profit: 0,
    total_net_profit: 0,
    avg_duration_seconds: 0,
    symbols: 'EURUSD',
    sampled_at: '2025-01-01T00:00:00Z',
    ...overrides,
  }
}

function hr(overrides: Partial<EAHistoryRow> = {}): EAHistoryRow {
  return {
    magic: 100,
    account_id: 'a',
    net_profit: 0,
    pips: 0,
    duration_seconds: 0,
    closed_at: null,
    symbol: 'EURUSD',
    direction: 'buy',
    ...overrides,
  }
}

describe('latestLive', () => {
  it('returns one row per (account, magic), keeping the most recent', () => {
    const rows = latestLive([
      mp({ account_id: 'a', magic: 100, sampled_at: '2025-01-01T00:00:00Z', total_net_profit: 1 }),
      mp({ account_id: 'a', magic: 100, sampled_at: '2025-01-01T01:00:00Z', total_net_profit: 2 }),
      mp({ account_id: 'a', magic: 200, sampled_at: '2025-01-01T00:30:00Z', total_net_profit: 5 }),
      mp({ account_id: 'b', magic: 100, sampled_at: '2025-01-01T00:00:00Z', total_net_profit: 3 }),
    ])
    expect(rows).toHaveLength(3)
    const am100 = rows.find(r => r.account_id === 'a' && r.magic === 100)
    expect(am100?.total_net_profit).toBe(2)
  })

  it('sorts by total_net_profit descending', () => {
    const rows = latestLive([
      mp({ account_id: 'a', magic: 1, total_net_profit: 1 }),
      mp({ account_id: 'a', magic: 2, total_net_profit: 5 }),
      mp({ account_id: 'a', magic: 3, total_net_profit: -1 }),
    ])
    expect(rows.map(r => r.magic)).toEqual([2, 1, 3])
  })

  it('returns empty array for empty input', () => {
    expect(latestLive([])).toEqual([])
  })
})

describe('historyByMagic', () => {
  it('aggregates trades, win rate, avg pips, avg hold', () => {
    const rows = historyByMagic([
      hr({ magic: 100, net_profit: 100, pips: 10, duration_seconds: 60 }),
      hr({ magic: 100, net_profit: -50, pips: -5, duration_seconds: 120 }),
      hr({ magic: 100, net_profit: 200, pips: 20, duration_seconds: 180 }),
    ])
    expect(rows).toHaveLength(1)
    expect(rows[0].magic).toBe(100)
    expect(rows[0].trades).toBe(3)
    expect(rows[0].winRate).toBeCloseTo((2 / 3) * 100, 5)
    expect(rows[0].netPnl).toBe(250)
    expect(rows[0].avgPips).toBeCloseTo(25 / 3, 5)
    expect(rows[0].avgHold).toBe(120)
  })

  it('skips trades with null magic', () => {
    const rows = historyByMagic([
      hr({ magic: 100, net_profit: 50 }),
      hr({ magic: null, net_profit: 999 }),
    ])
    expect(rows).toHaveLength(1)
    expect(rows[0].magic).toBe(100)
    expect(rows[0].netPnl).toBe(50)
  })

  it('filters by account when accountId provided', () => {
    const rows = historyByMagic(
      [
        hr({ magic: 100, account_id: 'a', net_profit: 100 }),
        hr({ magic: 100, account_id: 'b', net_profit: 999 }),
      ],
      'a',
    )
    expect(rows).toHaveLength(1)
    expect(rows[0].netPnl).toBe(100)
  })

  it('sorts by netPnl descending', () => {
    const rows = historyByMagic([
      hr({ magic: 100, net_profit: 50 }),
      hr({ magic: 200, net_profit: 200 }),
      hr({ magic: 300, net_profit: -10 }),
    ])
    expect(rows.map(r => r.magic)).toEqual([200, 100, 300])
  })

  it('treats breakeven trades as neither wins nor losses', () => {
    const rows = historyByMagic([
      hr({ magic: 100, net_profit: 0 }),
      hr({ magic: 100, net_profit: 100 }),
    ])
    expect(rows[0].trades).toBe(2)
    // 1 win out of 2 → 50%, breakeven counts toward total but not wins.
    expect(rows[0].winRate).toBe(50)
  })
})
