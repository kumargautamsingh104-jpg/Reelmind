import type { Metadata } from 'next'
import './globals.css'
import { ReelMindProvider } from '@/context/ReelMindContext'

export const metadata: Metadata = {
  title: 'ReelMind',
  description: 'AI content engine for Instagram Reels',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full" style={{ background: '#f0f4ff', color: '#0f172a' }}>
        <ReelMindProvider>{children}</ReelMindProvider>
      </body>
    </html>
  )
}
