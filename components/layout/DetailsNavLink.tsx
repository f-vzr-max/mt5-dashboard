'use client'
import { useRouter } from 'next/navigation'
import { type ReactNode, type MouseEvent } from 'react'

export default function DetailsNavLink({
  className,
  ariaCurrent,
  children,
  onNavigate,
}: {
  className?: string
  ariaCurrent?: 'page'
  children: ReactNode
  onNavigate?: () => void
}) {
  const router = useRouter()
  const onClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onNavigate?.()
    const id = typeof window !== 'undefined'
      ? window.localStorage.getItem('lastDetailsId')
      : null
    router.push(id ? `/details/${id}` : '/accounts')
  }
  return (
    <a href="/accounts" onClick={onClick} aria-current={ariaCurrent} className={className}>
      {children}
    </a>
  )
}
