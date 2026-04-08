'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Logo from './Logo'

interface DrawerProps { open: boolean; onClose: () => void }

export default function Drawer({ open, onClose }: DrawerProps) {
  const pathname = usePathname()
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const navItems = [
    { href: '/', icon: '✦', label: 'New Reel' },
    { href: '/history/scripts', icon: '📄', label: 'Scripts' },
    { href: '/history/videos', icon: '🎬', label: 'Videos' },
  ]

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 transition-opacity duration-300 ${open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        style={{ background: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      />
      {/* Drawer panel */}
      <div
        className={`fixed top-0 left-0 h-full w-[270px] z-50 flex flex-col transform transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: '#ffffff', borderRight: '1px solid #e2e8f0', boxShadow: '4px 0 24px rgba(99,102,241,0.1)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-5" style={{ borderBottom: '1px solid #e2e8f0' }}>
          <Logo size={30} textSize="text-[17px]" />
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center transition-colors text-xl leading-none"
            style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b' }}>
            ×
          </button>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-1 p-3 flex-1">
          {navItems.map(item => {
            const active = pathname === item.href
            return (
              <Link key={item.href} href={item.href} onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 text-[14px] font-medium transition-all"
                style={active ? {
                  background: 'rgba(99,102,241,0.08)',
                  color: '#6366f1',
                  border: '1px solid rgba(99,102,241,0.2)',
                } : {
                  color: '#64748b',
                }}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="px-5 py-4" style={{ borderTop: '1px solid #e2e8f0' }}>
          <p className="text-[11px]" style={{ color: '#cbd5e1' }}>ReelMind v1.0 · Phase 1</p>
        </div>
      </div>
    </>
  )
}
