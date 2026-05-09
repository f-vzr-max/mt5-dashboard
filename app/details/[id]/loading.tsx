import { Loader2 } from 'lucide-react'

export default function Loading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite"
         className="min-h-[60vh] flex items-center justify-center">
      <Loader2 className="animate-spin text-slate-400" size={36} />
      <span className="sr-only">Loading account details…</span>
    </div>
  )
}
