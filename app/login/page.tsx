import type { Metadata } from 'next'
import LoginForm from './LoginForm'

export const metadata: Metadata = {
  title: 'Sign in — MT5 Monitor',
}

export const dynamic = 'force-dynamic'

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-sm space-y-6 rounded-lg border border-slate-800 bg-slate-900 p-6 shadow-xl">
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-slate-100">MT5 Monitor</h1>
          <p className="text-xs text-slate-500">Sign in to continue.</p>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
