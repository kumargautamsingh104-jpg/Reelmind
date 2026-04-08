'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import DesktopSidebar from '@/components/DesktopSidebar'

interface Script {
  id: string
  question: string
  hook: string
  answer: string
  full_script: string
  created_at: string
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
}

function groupByDate(scripts: Script[]) {
  const groups: Record<string, Script[]> = {}
  scripts.forEach(s => {
    const key = formatDate(s.created_at)
    if (!groups[key]) groups[key] = []
    groups[key].push(s)
  })
  return groups
}

function isToday(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  return d.toDateString() === today.toDateString()
}

function isYesterday(iso: string) {
  const d = new Date(iso)
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return d.toDateString() === yesterday.toDateString()
}

function dateLabel(key: string, scripts: Script[]) {
  if (isToday(scripts[0].created_at)) return 'Today'
  if (isYesterday(scripts[0].created_at)) return 'Yesterday'
  return key
}

export default function ScriptsHistoryPage() {
  const [scripts, setScripts] = useState<Script[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/scripts')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) setScripts(d)
        else setError('Failed to load scripts')
        setLoading(false)
      })
      .catch(() => { setError('Failed to load scripts'); setLoading(false) })
  }, [])

  const groups = groupByDate(scripts)

  return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main">

        {/* Header */}
        <header className="shrink-0 relative flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
          <Link href="/" className="w-9 h-9 flex items-center justify-center " style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b' }}>←</Link>
          <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center">
            <span className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Saved Scripts</span>
            {scripts.length > 0 && <span className="text-[10px]" style={{ color: '#94a3b8' }}>{scripts.length} script{scripts.length !== 1 ? 's' : ''}</span>}
          </div>
          <div className="w-9" />
        </header>

        <div className="desktop-main-scroll">
          <div className="desktop-center" style={{ paddingTop: 24, paddingBottom: 48 }}>

            {loading ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px 0' }}>
                <span className="w-7 h-7 rounded-full border-2 border-indigo-200 border-t-indigo-500 animate-spin" />
              </div>
            ) : error ? (
              <div style={{ padding: '20px', background: 'rgba(239,68,68,0.06)', borderRadius: 0, border: '1px solid rgba(239,68,68,0.2)' }}>
                <p style={{ fontSize: 13, color: '#dc2626' }}>{error}</p>
              </div>
            ) : scripts.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 12 }}>
                <span style={{ fontSize: 40 }}>📄</span>
                <p style={{ fontSize: 15, fontWeight: 500, color: '#94a3b8' }}>No scripts saved yet</p>
                <Link href="/" style={{ fontSize: 13, fontWeight: 600, padding: '10px 20px', borderRadius: 0, background: 'rgba(99,102,241,0.08)', color: '#6366f1', border: '1px solid rgba(99,102,241,0.2)', textDecoration: 'none' }}>
                  Create your first reel →
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {Object.entries(groups).map(([dateKey, dayScripts]) => (
                  <div key={dateKey}>
                    {/* Date group header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6366f1' }}>
                          {dateLabel(dateKey, dayScripts)}
                        </span>
                        <span style={{ fontSize: 11, color: '#cbd5e1', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 0, padding: '1px 8px' }}>
                          {dayScripts.length}
                        </span>
                      </div>
                      <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
                    </div>

                    {/* Script cards */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {dayScripts.map(s => (
                        <div key={s.id}
                          style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: 0, overflow: 'hidden', boxShadow: '0 1px 6px rgba(99,102,241,0.06)', transition: 'box-shadow 0.15s' }}>

                          {/* Card top */}
                          <div style={{ padding: '16px 16px 12px 16px' }}>
                            {/* Time + badges row */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                              <span style={{ fontSize: 11, color: '#94a3b8' }}>{formatTime(s.created_at)}</span>
                              <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '3px 8px', borderRadius: 0, background: 'rgba(99,102,241,0.08)', color: '#6366f1', border: '1px solid rgba(99,102,241,0.2)' }}>
                                Script
                              </span>
                            </div>

                            {/* Hook */}
                            <div style={{ marginBottom: 8 }}>
                              <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6366f1', marginBottom: 4 }}>Hook</p>
                              <p style={{ fontSize: 14, fontWeight: 600, color: '#0f172a', lineHeight: 1.4, wordBreak: 'break-word' }}>{s.hook}</p>
                            </div>

                            {/* Topic */}
                            {s.question && (
                              <div style={{ padding: '8px 10px', background: '#f8faff', borderRadius: 0, border: '1px solid #e2e8f0' }}>
                                <p style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4, wordBreak: 'break-word' }}>
                                  <span style={{ color: '#94a3b8', fontWeight: 600 }}>Topic: </span>{s.question.split('\n')[0]}
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Expand toggle */}
                          <button
                            onClick={() => setExpanded(expanded === s.id ? null : s.id)}
                            style={{
                              width: '100%', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                              background: expanded === s.id ? 'rgba(99,102,241,0.04)' : '#fafbff',
                              borderTop: '1px solid #f1f5f9', cursor: 'pointer', fontFamily: 'inherit',
                            }}
                          >
                            <span style={{ fontSize: 12, fontWeight: 600, color: '#6366f1' }}>
                              {expanded === s.id ? '↑ Hide full script' : '↓ View full script'}
                            </span>
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>
                              {s.answer ? Math.round(s.answer.split(' ').length / 2.5) + 's read' : ''}
                            </span>
                          </button>

                          {/* Expanded answer */}
                          {expanded === s.id && (
                            <div style={{ padding: '14px 16px 16px 16px', borderTop: '1px solid #f1f5f9', background: '#fafbff' }}>
                              <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#94a3b8', marginBottom: 8 }}>Answer / Script</p>
                              <p style={{ fontSize: 13, color: '#0f172a', lineHeight: 1.7, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{s.answer}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
