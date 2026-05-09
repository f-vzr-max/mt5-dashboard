import { create } from 'zustand'

interface AppStore {
  unreadAlertCount: number
  incrementUnreadAlerts: () => void
  resetUnreadAlerts: () => void
  mobileDrawerOpen: boolean
  setMobileDrawerOpen: (open: boolean) => void
}

export const useAppStore = create<AppStore>((set) => ({
  unreadAlertCount: 0,
  incrementUnreadAlerts: () => set((s) => ({ unreadAlertCount: s.unreadAlertCount + 1 })),
  resetUnreadAlerts: () => set({ unreadAlertCount: 0 }),
  mobileDrawerOpen: false,
  setMobileDrawerOpen: (open) => set({ mobileDrawerOpen: open }),
}))
