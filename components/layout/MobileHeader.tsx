'use client'
import { Menu, Bell } from 'lucide-react'
import Link from 'next/link'
import { useAppStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export default function MobileHeader() {
  const setOpen = useAppStore((s) => s.setMobileDrawerOpen)
  const drawerOpen = useAppStore((s) => s.mobileDrawerOpen)
  const unread = useAppStore((s) => s.unreadAlertCount)
  return (
    <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-3 h-14 bg-slate-900/95 backdrop-blur border-b border-slate-800">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={drawerOpen}
        aria-hidden={drawerOpen || undefined}
        tabIndex={drawerOpen ? -1 : undefined}
        className={cn(
          'p-2 -ml-1 rounded-md text-slate-300 hover:text-slate-100 hover:bg-slate-800',
          drawerOpen && 'invisible',
        )}
      >
        <Menu size={22} />
      </button>
      <span className="text-sm font-bold uppercase tracking-widest text-slate-300">MT5 Monitor</span>
      <Link
        href="/alerts"
        aria-label="Alerts"
        className="relative p-2 -mr-1 rounded-md text-slate-300 hover:text-slate-100 hover:bg-slate-800"
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] rounded-full min-w-4 h-4 px-1 flex items-center justify-center font-bold leading-none">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </Link>
    </header>
  )
}
