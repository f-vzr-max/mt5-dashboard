'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { PRIMARY_NAV, MORE_ICON } from '@/lib/nav'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/lib/store'
import DetailsNavLink from './DetailsNavLink'

const PRIMARY_HREFS = new Set(PRIMARY_NAV.map((n) => n.href))

export default function BottomTabBar() {
  const pathname = usePathname()
  const setOpen = useAppStore((s) => s.setMobileDrawerOpen)
  const drawerOpen = useAppStore((s) => s.mobileDrawerOpen)
  const unread = useAppStore((s) => s.unreadAlertCount)
  const moreActive = !PRIMARY_HREFS.has(pathname) && pathname !== '/'

  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-6 bg-slate-900/95 backdrop-blur border-t border-slate-800 pb-[env(safe-area-inset-bottom)]"
    >
      {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
        const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
        const className = cn(
          'flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors min-h-14 relative',
          active ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
        )
        if (href === '/details') {
          return (
            <DetailsNavLink
              key={href}
              ariaCurrent={active ? 'page' : undefined}
              className={className}
            >
              <Icon size={20} />
              <span className="leading-tight">{label}</span>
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
            <Icon size={20} />
            <span className="leading-tight">{label === 'EA / Magic' ? 'EA' : label}</span>
            {label === 'Alerts' && unread > 0 && (
              <span className="absolute top-1 right-1/2 translate-x-3 bg-red-500 text-white text-[9px] rounded-full min-w-4 h-4 px-1 flex items-center justify-center font-bold leading-none">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>
        )
      })}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors min-h-14',
          moreActive ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
        )}
        aria-label="More navigation"
        aria-haspopup="dialog"
        aria-expanded={drawerOpen}
      >
        <MORE_ICON size={20} />
        <span className="leading-tight">More</span>
      </button>
    </nav>
  )
}
