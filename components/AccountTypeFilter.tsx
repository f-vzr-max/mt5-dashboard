'use client'

export type Filter = 'all' | 'live' | 'funded' | 'challenge' | 'demo'

const OPTIONS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'funded', label: 'Funded' },
  { value: 'challenge', label: 'Challenge' },
  { value: 'demo', label: 'Demo' },
]

export default function AccountTypeFilter({
  value,
  onChange,
  id,
}: {
  value: Filter
  onChange: (v: Filter) => void
  id?: string
}) {
  const selectId = id ?? 'account-type-filter'
  return (
    <div className="flex items-center gap-2 text-xs">
      <label htmlFor={selectId} className="text-slate-400">Type:</label>
      <select
        id={selectId}
        aria-label="Filter accounts by type"
        value={value}
        onChange={(e) => onChange(e.target.value as Filter)}
        className="bg-slate-800 border border-slate-700 text-slate-300 rounded px-2 py-1"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  )
}
