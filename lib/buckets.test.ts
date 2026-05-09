import { describe, expect, it } from 'vitest'
import { buildBuckets } from './buckets'
import type { TradeHistory } from './supabase'

function trade(net_profit: number, id = 1): TradeHistory {
  return {
    id,
    account_id: 'a',
    ticket: id,
    symbol: 'EURUSD',
    direction: 'buy',
    lots: 0.1,
    open_price: null,
    last_price: null,
    open_time: null,
    closed_at: null,
    duration_seconds: null,
    swap: null,
    commission: null,
    last_floating_profit: null,
    net_profit,
    pips: null,
    magic: null,
    comment: null,
  }
}

describe('buildBuckets', () => {
  it('returns empty array for empty trades', () => {
    expect(buildBuckets([])).toEqual([])
  })

  it('places a single positive trade in the right bucket', () => {
    const buckets = buildBuckets([trade(150)])
    expect(buckets.length).toBeGreaterThan(0)
    const total = buckets.reduce((s, b) => s + b.count, 0)
    expect(total).toBe(1)
    const matching = buckets.find(b => b.count > 0)
    expect(matching).toBeDefined()
    expect(matching!.positive).toBe(true)
    expect(matching!.label).toBe('+100')
  })

  it('places a single negative trade in the right bucket', () => {
    const buckets = buildBuckets([trade(-50)])
    const matching = buckets.find(b => b.count > 0)
    expect(matching).toBeDefined()
    expect(matching!.positive).toBe(false)
    expect(matching!.label).toBe('-100')
  })

  it('handles a mix of wins and losses', () => {
    const trades = [trade(50, 1), trade(150, 2), trade(-50, 3), trade(-150, 4)]
    const buckets = buildBuckets(trades)
    const total = buckets.reduce((s, b) => s + b.count, 0)
    expect(total).toBe(4)
    expect(buckets.some(b => b.positive)).toBe(true)
    expect(buckets.some(b => !b.positive)).toBe(true)
  })

  it('uses $100 bucket boundaries by default', () => {
    // Buckets are [low, low+size). With trades at 0, 99, 150, 250 the
    // bucket labels are anchored to multiples of 100.
    const buckets = buildBuckets([trade(0), trade(99), trade(150), trade(250)])
    const labels = buckets.map(b => b.label)
    expect(labels).toContain('+0')
    expect(labels).toContain('+100')
    expect(labels).toContain('+200')
    // 0 and 99 fall into +0 bucket
    const b0 = buckets.find(b => b.label === '+0')
    expect(b0?.count).toBe(2)
    // 150 falls into +100, 250 falls into +200
    expect(buckets.find(b => b.label === '+100')?.count).toBe(1)
    expect(buckets.find(b => b.label === '+200')?.count).toBe(1)
  })

  it('does not produce an unbounded number of buckets for large outliers', () => {
    // Pick values that lie strictly inside [start, end) so they all land in a
    // bucket. The right edge value of `endBucket` itself is excluded by
    // design (`low < endBucket`), so we keep the max strictly below it.
    const trades = [trade(-99_500), trade(50), trade(99_500)]
    const buckets = buildBuckets(trades, 1000)
    // Range is ~200_000; with size 1000 we expect ~200 buckets, not millions.
    expect(buckets.length).toBeGreaterThan(0)
    expect(buckets.length).toBeLessThan(500)
    const total = buckets.reduce((s, b) => s + b.count, 0)
    expect(total).toBe(3)
  })

  it('returns empty for non-positive bucket size', () => {
    expect(buildBuckets([trade(50)], 0)).toEqual([])
    expect(buildBuckets([trade(50)], -100)).toEqual([])
  })
})
