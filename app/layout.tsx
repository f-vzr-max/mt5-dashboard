import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Providers from './providers'
import Sidebar from '@/components/layout/Sidebar'
import MobileHeader from '@/components/layout/MobileHeader'
import MobileDrawer from '@/components/layout/MobileDrawer'
import BottomTabBar from '@/components/layout/BottomTabBar'
import AlertToastProvider from '@/components/layout/AlertToastProvider'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'MT5 Monitor',
  description: 'Multi-account MT5 monitoring dashboard',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-slate-950 text-slate-100 antialiased`}>
        <Providers>
          <AlertToastProvider />
          <MobileDrawer />
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex-1 flex flex-col min-w-0">
              <MobileHeader />
              <main id="main" className="flex-1 overflow-y-auto pb-24 md:pb-0">
                {children}
              </main>
            </div>
          </div>
          <BottomTabBar />
        </Providers>
      </body>
    </html>
  )
}
