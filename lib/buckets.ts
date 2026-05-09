import type { TradeHistory } from '@/lib/supabase'

export interface Bucket {
  label: string
  count: number
  positive: boolean
}

/**
 * Group trade net profits into fixed-size buckets for the P/L distribution
 * histogram. Returns an empty array for empty input. Bucket boundaries are
 * `[low, low + size)` and snap to multiples of `size` so the chart axis is
 * predictable across re-renders.
 */
export function buildBuckets(trades: TradeHistory[], size = 100): Bucket[] {
  if (!trades.length) return []
  if (size <= 0) return []

  const profits = trades.map(t => t.net_profit ?? 0)
  const min = Math.min(...profits)
  const max = Math.max(...profits)

  const startBucket = Math.floor(min / size) * size
  const endBucket = Math.ceil(max / size) * size

  const buckets: Bucket[] = []
  // Special case: every trade lands on the same bucket boundary (min === max
  // and that value snaps cleanly). Without this we'd return []. We still want
  // to show a single bar.
  if (startBucket === endBucket) {
    const count = trades.filter(t => (t.net_profit ?? 0) === startBucket).length
    buckets.push({
      label: startBucket >= 0 ? `+${startBucket}` : `${startBucket}`,
      count,
      positive: startBucket >= 0,
    })
    return buckets
  }

  for (let low = startBucket; low < endBucket; low += size) {
    const high = low + size
    const count = trades.filter(t => {
      const p = t.net_profit ?? 0
      return p >= low && p < high
    }).length
    buckets.push({
      label: low >= 0 ? `+${low}` : `${low}`,
      count,
      positive: low >= 0,
    })
  }

  return buckets
}
