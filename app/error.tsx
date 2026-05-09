'use client'

import { useEffect } from 'react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Surface for ops visibility — Next 16 already collects this server-side
    // but we still log on the client for in-browser debugging.
    console.error('App error boundary caught:', error)
  }, [error])

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div
        role="alert"
        aria-live="assertive"
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-4 shadow-xl"
      >
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Something went wrong</h2>
          <p className="text-sm text-slate-400 mt-1">
            The dashboard hit an unexpected error. You can try again, or reload the page if the
            problem keeps happening.
          </p>
        </div>
        {error?.message && (
          <pre className="text-xs font-mono text-red-400 bg-slate-950 border border-slate-800 rounded p-3 whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
            {error.message}
          </pre>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 transition-colors min-h-10"
          >
            Try again
          </button>
          <a
            href="/"
            className="px-4 py-2 rounded border border-slate-700 text-slate-300 text-sm font-medium hover:bg-slate-800 transition-colors min-h-10 inline-flex items-center"
          >
            Back to dashboard
          </a>
        </div>
      </div>
    </div>
  )
}
