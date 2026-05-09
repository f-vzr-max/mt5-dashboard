import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-lg p-6 text-center space-y-4 shadow-xl">
        <div className="text-5xl font-bold font-mono text-slate-700">404</div>
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Page not found</h2>
          <p className="text-sm text-slate-400 mt-1">
            The page you’re looking for doesn’t exist or may have moved.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center px-4 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 transition-colors min-h-10"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  )
}
