'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useReelMind } from '@/context/ReelMindContext'
import ScriptBox from '@/components/ScriptBox'
import DesktopSidebar from '@/components/DesktopSidebar'

const FounderIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <rect x="2" y="8" width="5" height="10" rx="1"
      stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
    <rect x="7.5" y="5" width="5" height="13" rx="1"
      stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
    <rect x="13" y="2" width="5" height="16" rx="1"
      stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
  </svg>
)

const StudentIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="6.5" r="2.5" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M4 17.5c0-3.038 2.686-5.5 6-5.5s6 2.462 6 5.5"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
)

const GeneralIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M10 2L11.8 7.5H17.5L12.9 10.9L14.7 16.5L10 13L5.3 16.5L7.1 10.9L2.5 7.5H8.2L10 2Z"
      stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
  </svg>
)

export default function TentativePage() {
  const router = useRouter()
  const {
    question, selectedHook, answer, setAnswer,
    setFinalScript, clearP4Messages,
    audience, setAudience,
  } = useReelMind()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const generateScript = async (pickedAudience: 'founder' | 'student' | 'other') => {
    if (loading) return
    setAudience(pickedAudience)
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/generate/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, audience: pickedAudience, hook: selectedHook }),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setAnswer(data.answer)
    } catch { setError('Something went wrong. Try again.') }
    finally { setLoading(false) }
  }

  const handleRegenerate = async () => {
    if (loading || !audience) return
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/generate/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, audience, hook: selectedHook }),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setAnswer(data.answer)
    } catch { setError('Something went wrong. Try again.') }
    finally { setLoading(false) }
  }

  const handleApprove = () => {
    clearP4Messages()
    setFinalScript(selectedHook ?? '', answer)
    router.push('/script/final')
  }

  // Back-nav edge case: audience already set but answer missing
  useEffect(() => {
    if (
      selectedHook &&
      !answer &&
      !loading &&
      (audience === 'founder' || audience === 'student' || audience === 'other')
    ) {
      generateScript(audience as 'founder' | 'student' | 'other')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const showPicker = !audience && !answer
  const showSpinner = loading
  const showScript = !!answer && !loading

  if (!selectedHook) return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main">
        <div className="flex-1 flex items-center justify-center px-5">
          <div className="text-center">
            <p className="text-[15px] font-medium mb-3" style={{ color: '#94a3b8' }}>No hook selected.</p>
            <Link href="/" className="text-[14px] font-semibold" style={{ color: '#6366f1' }}>Start over</Link>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main">

        <header className="relative flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
          <Link href="/hook"
            className="w-9 h-9 flex items-center justify-center"
            style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b' }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 13L5 8L10 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>
          <span className="absolute left-1/2 -translate-x-1/2 font-semibold text-[15px]"
            style={{ color: '#0f172a' }}>Your Script</span>
          <div className="w-9" />
        </header>

        <main className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-4" style={{ paddingBottom: 0 }}>

          {error && (
            <div className="px-4 py-3"
              style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <p className="text-[13px]" style={{ color: '#dc2626' }}>{error}</p>
            </div>
          )}

          <ScriptBox label="Hook" value={selectedHook} locked />

          {/* Archetype picker */}
          {showPicker && (
            <div style={{
              background: '#ffffff', border: '1.5px solid #e2e8f0',
              borderRadius: 0, padding: '20px',
            }}>
              <p style={{
                fontSize: 11, fontWeight: 700, letterSpacing: '0.1em',
                textTransform: 'uppercase', color: '#6366f1', marginBottom: 4,
              }}>Script Archetype</p>
              <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16, lineHeight: 1.5 }}>
                Pick the script style to generate your answer.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {/* Founder card */}
                <button
                  onClick={() => generateScript('founder')}
                  style={{
                    padding: '16px 14px', borderRadius: 0, textAlign: 'left',
                    cursor: 'pointer', fontFamily: 'inherit',
                    background: '#f8faff', border: '2px solid #e2e8f0',
                    transition: 'border-color 0.15s, background 0.15s',
                  }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLButtonElement
                    el.style.borderColor = '#6366f1'
                    el.style.background = 'rgba(99,102,241,0.04)'
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLButtonElement
                    el.style.borderColor = '#e2e8f0'
                    el.style.background = '#f8faff'
                  }}
                >
                  <div style={{
                    width: 36, height: 36, borderRadius: 0,
                    background: 'rgba(99,102,241,0.08)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#6366f1', marginBottom: 10,
                  }}>
                    <FounderIcon />
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 3, lineHeight: 1.2 }}>
                    Founder / Builder
                  </p>
                  <p style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4 }}>
                    Entrepreneurship, hiring, teams, philosophy
                  </p>
                  <div style={{ marginTop: 10, padding: '3px 8px', borderRadius: 0, background: '#f1f5f9', display: 'inline-block' }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                      Archetype A
                    </span>
                  </div>
                </button>

                {/* Student card */}
                <button
                  onClick={() => generateScript('student')}
                  style={{
                    padding: '16px 14px', borderRadius: 0, textAlign: 'left',
                    cursor: 'pointer', fontFamily: 'inherit',
                    background: '#f8faff', border: '2px solid #e2e8f0',
                    transition: 'border-color 0.15s, background 0.15s',
                  }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLButtonElement
                    el.style.borderColor = '#10b981'
                    el.style.background = 'rgba(16,185,129,0.04)'
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLButtonElement
                    el.style.borderColor = '#e2e8f0'
                    el.style.background = '#f8faff'
                  }}
                >
                  <div style={{
                    width: 36, height: 36, borderRadius: 0,
                    background: 'rgba(16,185,129,0.08)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#10b981', marginBottom: 10,
                  }}>
                    <StudentIcon />
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 3, lineHeight: 1.2 }}>
                    Student / Professional
                  </p>
                  <p style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4 }}>
                    AI tools, jobs, LinkedIn, career strategy
                  </p>
                  <div style={{ marginTop: 10, padding: '3px 8px', borderRadius: 0, background: '#f1f5f9', display: 'inline-block' }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#94a3b8', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                      Archetype B
                    </span>
                  </div>
                </button>

                {/* General / Mixed card — spans full width */}
                <button
                  onClick={() => generateScript('other')}
                  style={{
                    gridColumn: '1 / -1',
                    padding: '16px 14px', borderRadius: 0, textAlign: 'left',
                    cursor: 'pointer', fontFamily: 'inherit',
                    background: '#fffbf0', border: '2px solid #e2e8f0',
                    transition: 'border-color 0.15s, background 0.15s',
                    display: 'flex', alignItems: 'center', gap: 14,
                  }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLButtonElement
                    el.style.borderColor = '#f59e0b'
                    el.style.background = 'rgba(245,158,11,0.05)'
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLButtonElement
                    el.style.borderColor = '#e2e8f0'
                    el.style.background = '#fffbf0'
                  }}
                >
                  <div style={{
                    width: 36, height: 36, borderRadius: 0, flexShrink: 0,
                    background: 'rgba(245,158,11,0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#f59e0b',
                  }}>
                    <GeneralIcon />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 2, lineHeight: 1.2 }}>
                      General / Mixed
                    </p>
                    <p style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4 }}>
                      Any topic, broad audience, no archetype constraints
                    </p>
                  </div>
                  <div style={{ padding: '3px 8px', borderRadius: 0, background: '#fef3c7', flexShrink: 0 }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#d97706', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                      Archetype C
                    </span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Loading spinner */}
          {showSpinner && (
            <div style={{
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 10, padding: '32px 20px',
            }}>
              <span style={{
                width: 22, height: 22, borderRadius: '50%',
                border: '2.5px solid rgba(99,102,241,0.2)',
                borderTopColor: '#6366f1', display: 'inline-block',
                animation: 'spin 0.7s linear infinite',
              }} />
              <p style={{ fontSize: 13, color: '#94a3b8' }}>Writing your script...</p>
            </div>
          )}

          {/* Archetype badge — shows selected archetype + Change button */}
          {showScript && audience && (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '8px 12px',
              background: audience === 'founder'
                ? 'rgba(99,102,241,0.06)'
                : audience === 'student'
                ? 'rgba(16,185,129,0.06)'
                : 'rgba(245,158,11,0.06)',
              border: `1px solid ${
                audience === 'founder' ? 'rgba(99,102,241,0.2)'
                : audience === 'student' ? 'rgba(16,185,129,0.2)'
                : 'rgba(245,158,11,0.2)'
              }`,
            }}>
              <span style={{
                fontSize: 11, fontWeight: 700, letterSpacing: '0.04em',
                color: audience === 'founder' ? '#6366f1'
                  : audience === 'student' ? '#10b981'
                  : '#f59e0b',
              }}>
                {audience === 'founder' ? '📊 Archetype A · Founder / Builder'
                  : audience === 'student' ? '👤 Archetype B · Student / Professional'
                  : '⭐ Archetype C · General / Mixed'}
              </span>
              <button
                onClick={() => { setAudience(''); setAnswer('') }}
                style={{
                  fontSize: 11, fontWeight: 600, color: '#6366f1',
                  background: 'none', border: 'none', cursor: 'pointer',
                  padding: '2px 6px', textDecoration: 'underline',
                }}>
                Change
              </button>
            </div>
          )}

          {/* Answer ScriptBox */}
          {showScript && (
            <ScriptBox label="Answer" value={answer} onChange={setAnswer} minHeight="140px" />
          )}

        </main>

        {/* Sticky footer — action buttons */}
        {showScript && (
          <div className="flex gap-3 shrink-0 px-5 pt-2 pb-6"
            style={{ borderTop: '1px solid #e2e8f0', background: '#ffffff' }}>
            {/* Regen */}
            <button
              onClick={handleRegenerate}
              disabled={loading}
              className="flex-1 py-2.5 text-[13px] flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 active:scale-95 whitespace-nowrap"
              style={{
                background: loading ? '#f8faff' : 'linear-gradient(135deg, #f59e0b, #f97316)',
                border: 'none',
                color: loading ? '#94a3b8' : 'white',
                fontWeight: 700,
                boxShadow: loading ? 'none' : '0 4px 14px rgba(245,158,11,0.35)',
              }}>
              {loading
                ? <span className="w-3.5 h-3.5 rounded-full border-2 border-amber-300 border-t-amber-500 animate-spin" />
                : <span style={{ fontSize: 15 }}>↺</span>
              } Regen
            </button>

            {/* Chat — navigates to P3 page */}
            <button
              onClick={() => router.push('/script/chat')}
              disabled={loading}
              className="py-2.5 text-[13px] font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 active:scale-95 whitespace-nowrap"
              style={{
                flex: 2,
                background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                border: 'none',
                color: 'white',
                boxShadow: '0 4px 14px rgba(99,102,241,0.3)',
              }}>
              Chat (P3)
            </button>

            {/* Approve */}
            <button
              onClick={handleApprove}
              disabled={loading}
              className="flex-1 py-2.5 text-[13px] font-bold flex items-center justify-center transition-all disabled:opacity-40 active:scale-95 whitespace-nowrap"
              style={{
                background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                color: 'white',
                border: 'none',
                boxShadow: '0 4px 14px rgba(99,102,241,0.3)',
              }}>
              Approve
            </button>
          </div>
        )}

      </div>
    </div>
  )
}
