'use client'
import * as Dialog from '@radix-ui/react-dialog'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { X, LogOut } from 'lucide-react'
import { NAV } from '@/lib/nav'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/lib/store'
import DetailsNavLink from './DetailsNavLink'

export default function MobileDrawer() {
  const pathname = usePathname()
  const open = useAppStore((s) => s.mobileDrawerOpen)
  const setOpen = useAppStore((s) => s.setMobileDrawerOpen)
  const unread = useAppStore((s) => s.unreadAlertCount)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-slate-900 border-r border-slate-800 shadow-xl flex flex-col motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:slide-out-to-left motion-safe:data-[state=open]:slide-in-from-left motion-safe:duration-200"
        >
          <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800">
            <Dialog.Title className="text-xs font-bold uppercase tracking-widest text-slate-400">
              MT5 Monitor
            </Dialog.Title>
            <Dialog.Close
              aria-label="Close menu"
              className="p-1.5 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            >
              <X size={18} />
            </Dialog.Close>
          </div>
          <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
              const className = cn(
                'flex items-center gap-3 px-3 py-3 rounded-md text-sm transition-colors',
                active
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
              )
              if (href === '/details') {
                return (
                  <DetailsNavLink
                    key={href}
                    ariaCurrent={active ? 'page' : undefined}
                    onNavigate={() => setOpen(false)}
                    className={className}
                  >
                    <Icon size={18} />
                    <span className="flex-1">{label}</span>
                  </DetailsNavLink>
                )
              }
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  className={className}
                >
                  <Icon size={18} />
                  <span className="flex-1">{label}</span>
                  {label === 'Alerts' && unread > 0 && (
                    <span className="bg-red-500 text-white text-xs rounded-full min-w-5 h-5 px-1 flex items-center justify-center font-bold">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
          <div className="border-t border-slate-800 px-3 py-3">
            <form action="/logout" method="post">
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-sm text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-slate-100"
              >
                <LogOut size={18} />
                <span>Logout</span>
              </button>
            </form>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
