'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Drawer from '@/components/Drawer'
import DesktopSidebar from '@/components/DesktopSidebar'
import Logo from '@/components/Logo'
import { useReelMind } from '@/context/ReelMindContext'


const TONE_OPTIONS = [
  { id: 'raw', label: 'Raw & Real', desc: 'Unfiltered personal truth' },
  { id: 'educational', label: 'Educational', desc: 'Teach something valuable' },
  { id: 'controversial', label: 'Controversial', desc: 'Challenge the norm' },
  { id: 'motivational', label: 'Motivational', desc: 'Inspire action' },
]


export default function HomePage() {
  const router = useRouter()
  const { question, setQuestion, setHooks, resetAll } = useReelMind()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedTone, setSelectedTone] = useState('')
  // Empty on server → filled client-only (avoids SSR/hydration mismatch with Math.random)
  const [suggestions, setSuggestions] = useState<string[]>([])

  useEffect(() => {
    // Fetch suggestions from DB — shows actual topics Arnav has created reels about
    const fetchSuggestions = () => {
      fetch('/api/scripts/suggestions')
        .then(r => r.json())
        .then(d => { if (d.suggestions?.length) setSuggestions(d.suggestions) })
        .catch(() => {})
    }
    fetchSuggestions()
    // Refresh when user comes back to tab
    const onFocus = () => fetchSuggestions()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  const buildFullQuestion = () => {
    let q = question.trim()
    const extras: string[] = []
    const tone = TONE_OPTIONS.find(t => t.id === selectedTone)
    if (tone) extras.push('Tone: ' + tone.label.replace(/^\S+\s/, ''))
    if (extras.length) q += '\n\n[' + extras.join(' · ') + ']'
    return q
  }

  const handleSubmit = async () => {
    if (!question.trim() || loading) return
    setError('')
    setLoading(true)
    const fullQ = buildFullQuestion()
    resetAll()
    setQuestion(fullQ)
    try {
      const res = await fetch('/api/generate/hook', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: fullQ }),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setHooks([
        { text: data.hook1, score: data.score1, reason: data.reason1 },
        { text: data.hook2, score: data.score2, reason: data.reason2 },
      ])
      router.push('/hook')
    } catch { setError('Something went wrong. Please try again.') }
    finally { setLoading(false) }
  }

  return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <div className="desktop-main">

        {/* Mobile-only header */}
        <header className="mobile-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #e2e8f0', background: '#ffffff', flexShrink: 0 }}>
          <button onClick={() => setDrawerOpen(true)} style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 0, background: '#f1f5f9', border: '1px solid #e2e8f0', cursor: 'pointer' }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <path d="M4 6h16M4 12h16M4 18h10" stroke="#64748b" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
          <Logo size={26} textSize="text-[15px]" />
          <div style={{ width: 36 }} />
        </header>

        <div className="desktop-main-scroll">
          <div className="desktop-center" style={{ paddingTop: 36, paddingBottom: 48 }}>

            {/* Page header */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 12px', borderRadius: 0, background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', marginBottom: 14 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#6366f1', display: 'inline-block', flexShrink: 0 }} />
                <span style={{ fontSize: 11, fontWeight: 600, color: '#6366f1', letterSpacing: '0.03em' }}>AI Script Engine</span>
              </div>
              <h1 style={{ fontSize: 'clamp(22px, 3.5vw, 32px)', fontWeight: 800, color: '#0f172a', lineHeight: 1.2, marginBottom: 8 }}>
                What should Arnav<br />
                <span style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  talk about today?
                </span>
              </h1>
              <p style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>Fill in the brief. The more specific, the better the hooks.</p>
            </div>

            {/* FORM CARD */}
            <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: 0, overflow: 'hidden', boxShadow: '0 2px 16px rgba(99,102,241,0.07)' }}>

              {/* SECTION 1: TOPIC */}
              <div style={{ padding: '20px 20px 16px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6366f1' }}>① Topic / Question</span>
                  <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 600 }}>required</span>
                </div>
                <textarea
                  value={question}
                  onChange={e => setQuestion(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit() } }}
                  disabled={loading}
                  placeholder="e.g. Why most founders hire too fast and regret it"
                  rows={3}
                  style={{
                    width: '100%', resize: 'none', outline: 'none', display: 'block',
                    background: '#f8faff', border: '1.5px solid #e2e8f0', borderRadius: 0,
                    padding: '12px 14px', fontSize: 14, color: '#0f172a', lineHeight: 1.6,
                    transition: 'border-color 0.15s, box-shadow 0.15s', fontFamily: 'inherit',
                  }}
                  onFocus={e => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.1)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = 'none' }}
                />
                <div style={{ marginTop: 10 }}>
                  <p style={{ fontSize: 11, color: '#cbd5e1', marginBottom: 7 }}>Quick fill</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    {suggestions.map(s => (
                      <button key={s} onClick={() => setQuestion(s)}
                        style={{
                          fontSize: 11, padding: '6px 10px', borderRadius: 0, cursor: 'pointer',
                          background: question === s ? 'rgba(99,102,241,0.1)' : '#f1f5f9',
                          border: '1px solid ' + (question === s ? 'rgba(99,102,241,0.3)' : '#e2e8f0'),
                          color: question === s ? '#6366f1' : '#64748b',
                          transition: 'all 0.12s', fontFamily: 'inherit',
                          textAlign: 'left', whiteSpace: 'normal', lineHeight: 1.4,
                        }}
                      >{s}</button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ height: 1, background: '#f1f5f9' }} />

              {/* SECTION 2: TONE */}
              <div style={{ padding: '16px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6366f1' }}>② Tone</span>
                  <span style={{ fontSize: 10, color: '#94a3b8' }}>optional</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, alignItems: 'stretch' }}>
                  {TONE_OPTIONS.map(t => (
                    <button key={t.id} onClick={() => setSelectedTone(selectedTone === t.id ? '' : t.id)}
                      style={{
                        padding: '10px 12px', borderRadius: 0, textAlign: 'left', cursor: 'pointer',
                        minHeight: 56, display: 'flex', flexDirection: 'column', justifyContent: 'center',
                        background: selectedTone === t.id ? 'rgba(99,102,241,0.08)' : '#f8faff',
                        border: '1.5px solid ' + (selectedTone === t.id ? 'rgba(99,102,241,0.35)' : '#e2e8f0'),
                        transition: 'all 0.12s', fontFamily: 'inherit',
                      }}
                    >
                      <p style={{ fontSize: 12, fontWeight: 600, color: selectedTone === t.id ? '#6366f1' : '#0f172a', marginBottom: 2 }}>{t.label}</p>
                      <p style={{ fontSize: 11, color: '#94a3b8' }}>{t.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div style={{ margin: '0 20px', padding: '10px 14px', borderRadius: 0, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <p style={{ fontSize: 13, color: '#dc2626' }}>{error}</p>
                </div>
              )}

              {/* CTA */}
              <div style={{ padding: '16px 20px 20px 20px' }}>
                <button
                  onClick={handleSubmit}
                  disabled={!question.trim() || loading}
                  style={{
                    width: '100%', height: 52,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                    background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)',
                    borderRadius: 0, border: 'none', color: '#ffffff',
                    fontSize: 15, fontWeight: 700, fontFamily: 'inherit',
                    cursor: loading || !question.trim() ? 'not-allowed' : 'pointer',
                    opacity: !question.trim() || loading ? 0.4 : 1,
                    boxShadow: '0 4px 18px rgba(99,102,241,0.3)',
                    transition: 'opacity 0.15s',
                  }}
                >
                  {loading ? (
                    <>
                      <span style={{ width: 16, height: 16, borderRadius: '50%', border: '2.5px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
                      Generating hooks...
                    </>
                  ) : <>✦ Generate Hooks</>}
                </button>
              </div>
            </div>

            {/* How it works */}
            <div style={{ marginTop: 20, padding: '18px 20px', background: '#ffffff', borderRadius: 0, border: '1px solid #e2e8f0' }}>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#cbd5e1', marginBottom: 14 }}>How it works</p>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {[
                  { n: '1', label: 'Fill the topic brief', sub: 'Add an optional tone' },
                  { n: '2', label: 'Pick and approve a hook', sub: 'AI generates 2 scored options' },
                  { n: '3', label: 'Pick script archetype', sub: 'Founder (A) or Student (B)' },
                  { n: '4', label: 'Review your script', sub: 'P2 writes the full archetype script' },
                  { n: '5', label: 'Refine and polish (P3/P4)', sub: 'Chat to perfect it, then CREATE' },
                ].map((s, i, arr) => (
                  <div key={s.n} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, width: 24 }}>
                      <div style={{
                        width: 24, height: 24, borderRadius: '50%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: s.n === '1' ? '#6366f1' : 'rgba(99,102,241,0.1)',
                        color: s.n === '1' ? '#fff' : '#6366f1',
                        fontSize: 11, fontWeight: 700, flexShrink: 0,
                      }}>{s.n}</div>
                      {i < arr.length - 1 && <div style={{ width: 1.5, height: 16, background: '#e2e8f0', marginTop: 2 }} />}
                    </div>
                    <div style={{ paddingBottom: i < arr.length - 1 ? 14 : 0, paddingTop: 2 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', lineHeight: 1.3 }}>{s.label}</p>
                      <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{s.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
