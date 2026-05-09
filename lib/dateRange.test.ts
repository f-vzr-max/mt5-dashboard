import { describe, expect, it } from 'vitest'
import { filterByRange } from './dateRange'
import type { AccountSnapshot } from './supabase'

function snap(sampled_at: string): AccountSnapshot {
  return {
    id: 0,
    account_id: 'a',
    balance: null,
    equity: null,
    margin: null,
    free_margin: null,
    margin_level_pct: null,
    floating_pl: null,
    open_positions_count: null,
    total_lots: null,
    peak_equity_session: null,
    drawdown_from_peak_pct: null,
    sampled_at,
  }
}

const NOW = new Date('2025-01-01T12:00:00Z').getTime()

describe('filterByRange', () => {
  it('returns the input array as-is for ALL', () => {
    const input = [snap('2024-01-01T00:00:00Z'), snap('2025-01-01T00:00:00Z')]
    expect(filterByRange(input, 'ALL', NOW)).toEqual(input)
  })

  it('returns empty array for empty input', () => {
    expect(filterByRange([], '1H', NOW)).toEqual([])
  })

  it('filters to last hour for 1H', () => {
    const out = filterByRange(
      [
        snap('2025-01-01T10:00:00Z'), // 2h ago, excluded
        snap('2025-01-01T11:30:00Z'), // 30m ago, included
        snap('2025-01-01T11:59:00Z'), // 1m ago, included
      ],
      '1H',
      NOW,
    )
    expect(out).toHaveLength(2)
  })

  it('filters to last 4 hours for 4H', () => {
    const out = filterByRange(
      [
        snap('2025-01-01T07:00:00Z'), // 5h ago, excluded
        snap('2025-01-01T08:30:00Z'), // 3.5h ago, included
        snap('2025-01-01T11:00:00Z'), // 1h ago, included
      ],
      '4H',
      NOW,
    )
    expect(out).toHaveLength(2)
  })

  it('filters to last day for 1D', () => {
    const out = filterByRange(
      [
        snap('2024-12-30T00:00:00Z'), // older, excluded
        snap('2024-12-31T13:00:00Z'), // 23h ago, included
      ],
      '1D',
      NOW,
    )
    expect(out).toHaveLength(1)
  })

  it('filters to last 7 days for 7D', () => {
    const out = filterByRange(
      [
        snap('2024-12-23T00:00:00Z'), // 9d ago, excluded
        snap('2024-12-26T00:00:00Z'), // 6d ago, included
        snap('2025-01-01T11:00:00Z'), // 1h ago, included
      ],
      '7D',
      NOW,
    )
    expect(out).toHaveLength(2)
  })

  it('drops snapshots with unparseable timestamps', () => {
    const out = filterByRange([snap('not a date')], '1H', NOW)
    expect(out).toHaveLength(0)
  })

  it('cutoff is inclusive', () => {
    // Exactly 1 hour ago should still pass for 1H.
    const exactly = new Date(NOW - 3600 * 1000).toISOString()
    const out = filterByRange([snap(exactly)], '1H', NOW)
    expect(out).toHaveLength(1)
  })
})
