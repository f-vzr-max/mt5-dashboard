import type { AccountSnapshot } from '@/lib/supabase'

export const RANGES = ['1H', '4H', '1D', '7D', 'ALL'] as const
export type Range = (typeof RANGES)[number]

const RANGE_SECONDS: Record<Exclude<Range, 'ALL'>, number> = {
  '1H': 3600,
  '4H': 14400,
  '1D': 86400,
  '7D': 604800,
}

/**
 * Filter snapshots to those within `range` of now. `'ALL'` returns the
 * input array as-is. Cutoff is inclusive (`>= cutoff`). Snapshots whose
 * `sampled_at` cannot be parsed as a date are dropped (they would compare
 * NaN < cutoff).
 *
 * `now` is injectable for testing.
 */
export function filterByRange(
  snapshots: AccountSnapshot[],
  range: Range,
  now: number = Date.now(),
): AccountSnapshot[] {
  if (range === 'ALL') return snapshots
  const seconds = RANGE_SECONDS[range]
  const cutoff = now - seconds * 1000
  return snapshots.filter(s => {
    const t = new Date(s.sampled_at).getTime()
    return Number.isFinite(t) && t >= cutoff
  })
}
