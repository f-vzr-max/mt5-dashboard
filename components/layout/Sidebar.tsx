'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Settings, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/lib/store'
import { NAV } from '@/lib/nav'
import DetailsNavLink from './DetailsNavLink'

export default function Sidebar() {
  const pathname = usePathname()
  const unread = useAppStore((s) => s.unreadAlertCount)
  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col bg-slate-900 border-r border-slate-800 min-h-screen">
      <div className="px-4 py-5 border-b border-slate-800">
        <span className="text-xs font-bold uppercase tracking-widest text-slate-400">MT5 Monitor</span>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          const className = cn(
            'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
            active
              ? 'bg-slate-800 text-slate-100'
              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
          )
          if (href === '/details') {
            return (
              <DetailsNavLink
                key={href}
                ariaCurrent={active ? 'page' : undefined}
                className={className}
              >
                <Icon size={16} />
                <span className="flex-1">{label}</span>
              </DetailsNavLink>
            )
          }
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={className}
            >
              <Icon size={16} />
              <span className="flex-1">{label}</span>
              {label === 'Alerts' && unread > 0 && (
                <span className="bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="px-4 py-3 border-t border-slate-800 space-y-2">
        <Link
          href="/settings"
          aria-current={pathname.startsWith('/settings') ? 'page' : undefined}
          className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200"
        >
          <Settings size={13} /> Settings
        </Link>
        <form action="/logout" method="post">
          <button
            type="submit"
            aria-label="Sign out"
            className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200"
          >
            <LogOut size={13} /> Logout
          </button>
        </form>
      </div>
    </aside>
  )
}
