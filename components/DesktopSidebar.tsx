'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Logo from './Logo'

const NavNewIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
)
const NavScriptsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <rect x="2.5" y="1.5" width="9" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M5 5h5M5 8h5M5 11h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
  </svg>
)
const NavAudioIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <rect x="5.5" y="1.5" width="5" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M2.5 8a5.5 5.5 0 0 0 11 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <path d="M8 13.5v1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
)
const NavVideosIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <rect x="1.5" y="3.5" width="9" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M10.5 6.5L14.5 4.5v7l-4-2V6.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
  </svg>
)

const navItems = [
  { href: '/', Icon: NavNewIcon, label: 'New Reel', desc: 'Start fresh' },
  { href: '/history/scripts', Icon: NavScriptsIcon, label: 'Scripts', desc: 'Saved scripts' },
  { href: '/history/audio', Icon: NavAudioIcon, label: 'Audio', desc: 'Voiceovers' },
  { href: '/history/videos', Icon: NavVideosIcon, label: 'Videos', desc: 'Your reels' },
]

const pipeline = [
  { step: '1', label: 'Topic', href: '/' },
  { step: '2', label: 'Hook', href: '/hook' },
  { step: '3', label: 'Script', href: '/script/tentative' },
  { step: '4', label: 'Refine (P3)', href: '/script/chat' },
  { step: '5', label: 'Polish (P4)', href: '/script/final' },
  { step: '6', label: 'Audio', href: '/audio' },
  { step: '7', label: 'Video', href: '/video' },
]

export default function DesktopSidebar() {
  const pathname = usePathname()
  const currentIdx = pipeline.findIndex(p => p.href === pathname)

  return (
    <aside className="desktop-sidebar">
      <div style={{ padding: '0 20px 24px 20px', borderBottom: '1px solid #f1f5f9' }}>
        <Logo size={32} textSize="text-[18px]" />
      </div>

      <nav style={{ padding: '16px 12px', flex: 1 }}>
        <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#cbd5e1', padding: '0 8px', marginBottom: 6 }}>Menu</p>
        {navItems.map(item => {
          const active = pathname === item.href
          return (
            <Link key={item.href} href={item.href}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 12px', borderRadius: 0, marginBottom: 2,
                textDecoration: 'none',
                background: active ? 'rgba(99,102,241,0.1)' : 'transparent',
                border: active ? '1.5px solid rgba(99,102,241,0.25)' : '1.5px solid transparent',
                transition: 'all 0.15s',
              }}
            >
              <span style={{
                width: 32, height: 32, borderRadius: 0, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: active ? 'rgba(99,102,241,0.12)' : '#f1f5f9',
                color: active ? '#6366f1' : '#64748b',
                transition: 'all 0.15s',
              }}>
                <item.Icon />
              </span>
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, color: active ? '#6366f1' : '#0f172a', lineHeight: 1.2 }}>{item.label}</p>
                <p style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1 }}>{item.desc}</p>
              </div>
            </Link>
          )
        })}

        <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#cbd5e1', padding: '0 8px', marginTop: 22, marginBottom: 12 }}>Pipeline</p>
        <div style={{ padding: '0 8px', display: 'flex', flexDirection: 'column' }}>
          {pipeline.map((s, i) => {
            const active = pathname === s.href
            const isPast = currentIdx > i
            return (
              <div key={s.href} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 22, flexShrink: 0 }}>
                  <div style={{
                    width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10, fontWeight: 700,
                    background: active ? '#6366f1' : isPast ? '#10b981' : '#f1f5f9',
                    color: active ? '#ffffff' : isPast ? '#ffffff' : '#94a3b8',
                    border: active ? 'none' : isPast ? 'none' : '1px solid #e2e8f0',
                    boxShadow: active ? '0 0 0 3px rgba(99,102,241,0.2)' : 'none',
                    transition: 'all 0.2s',
                  }}>
                    {isPast ? (
                      <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                        <path d="M2 5.5L4.5 8L9 3" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    ) : s.step}
                  </div>
                  {i < pipeline.length - 1 && (
                    <div style={{ width: 2, height: 18, background: isPast ? '#10b981' : '#f1f5f9', marginTop: 2, borderRadius: 0 }} />
                  )}
                </div>
                <p style={{
                  fontSize: 12, fontWeight: active ? 700 : 400,
                  color: active ? '#0f172a' : isPast ? '#64748b' : '#94a3b8',
                  paddingBottom: i < pipeline.length - 1 ? 16 : 0,
                  paddingTop: 3, lineHeight: 1.2,
                }}>{s.label}</p>
              </div>
            )
          })}
        </div>
      </nav>

      <div style={{ padding: '14px 20px', borderTop: '1px solid #f1f5f9' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 8px', borderRadius: 0, background: '#f1f5f9' }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
          <span style={{ fontSize: 10, fontWeight: 600, color: '#64748b' }}>v1.1 · Phase 2</span>
        </div>
      </div>
    </aside>
  )
}
