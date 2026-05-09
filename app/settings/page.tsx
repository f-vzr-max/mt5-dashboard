export const metadata = {
  title: 'Settings · MT5 Monitor',
}

export default function SettingsPage() {
  return (
    <div className="p-3 sm:p-6 space-y-4 sm:space-y-6">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-100">Settings</h1>
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-2">
        <h2 className="text-sm font-medium text-slate-300 uppercase tracking-wider">
          Coming soon
        </h2>
        <p className="text-sm text-slate-400">
          Account preferences, alert thresholds, and notification rules will live here. For
          now, settings are managed directly in Supabase and the MT5 logger config.
        </p>
      </div>
    </div>
  )
}
