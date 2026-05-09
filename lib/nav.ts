import {
  LayoutDashboard, Users, SquareUser, Bot, BarChart2, History,
  TrendingUp, Bell, Activity, MoreHorizontal,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  primary?: boolean
}

export const NAV: NavItem[] = [
  { href: '/', label: 'Home', icon: LayoutDashboard, primary: true },
  { href: '/accounts', label: 'Accounts', icon: Users, primary: true },
  { href: '/details', label: 'Details', icon: SquareUser, primary: true },
  { href: '/ea', label: 'EA / Magic', icon: Bot, primary: true },
  { href: '/exposure', label: 'Exposure', icon: BarChart2 },
  { href: '/history', label: 'History', icon: History },
  { href: '/performance', label: 'Performance', icon: TrendingUp },
  { href: '/alerts', label: 'Alerts', icon: Bell, primary: true },
  { href: '/health', label: 'Health', icon: Activity },
]

export const PRIMARY_NAV = NAV.filter((n) => n.primary)
export const MORE_ICON = MoreHorizontal
