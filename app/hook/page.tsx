'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useReelMind } from '@/context/ReelMindContext'
import HookCard from '@/components/HookCard'
import DesktopSidebar from '@/components/DesktopSidebar'

export default function HookPage() {
  const router = useRouter()
  const { question, hooks, setHooks, updateHook, approveHook } = useReelMind()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleRegenerate = async () => {
    if (loading) return
    setError(''); setLoading(true)
    try {
      const res = await fetch('/api/generate/hook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question }) })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setHooks([{ text: data.hook1, score: data.score1, reason: data.reason1 }, { text: data.hook2, score: data.score2, reason: data.reason2 }])
    } catch { setError('Something went wrong. Try again.') }
    finally { setLoading(false) }
  }

  const handleApprove = (index: 0 | 1) => {
    if (loading || !hooks) return
    approveHook(hooks[index].text)
    router.push('/script/tentative')
  }

  if (!hooks) return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main">
        <div className="flex-1 flex items-center justify-center px-5">
          <div className="text-center">
            <p className="text-[15px] font-medium mb-3" style={{ color: '#94a3b8' }}>No hooks generated yet.</p>
            <Link href="/" className="text-[14px] font-semibold" style={{ color: '#6366f1' }}>← Go back</Link>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main">
        <header className="relative flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
          <Link href="/" className="w-9 h-9 flex items-center justify-center transition-colors" style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b' }}>←</Link>
          <span className="absolute left-1/2 -translate-x-1/2 font-semibold text-[15px]" style={{ color: '#0f172a' }}>Choose Your Hook</span>
          <div className="w-9" />
        </header>

        <main className="flex-1 flex flex-col px-5 py-5 gap-4 overflow-y-auto">
          {error && (
            <div className="px-4 py-3 " style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <p className="text-[13px]" style={{ color: '#dc2626' }}>{error}</p>
            </div>
          )}
          <p className="text-[12px]" style={{ color: '#94a3b8' }}>Tap hook text to edit. Approve one to continue.</p>
          <HookCard text={hooks[0].text} score={hooks[0].score} reason={hooks[0].reason} index={0} onTextChange={t => updateHook(0, t)} onApprove={() => handleApprove(0)} approving={false} disabled={loading} />
          <HookCard text={hooks[1].text} score={hooks[1].score} reason={hooks[1].reason} index={1} onTextChange={t => updateHook(1, t)} onApprove={() => handleApprove(1)} approving={false} disabled={loading} />
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button onClick={handleRegenerate} disabled={loading}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                padding: '12px 28px',
                fontSize: 14, fontWeight: 700,
                borderRadius: 0, border: 'none',
                background: loading ? '#f8faff' : 'linear-gradient(135deg, #f59e0b, #f97316)',
                color: loading ? '#94a3b8' : '#ffffff',
                boxShadow: loading ? 'none' : '0 4px 14px rgba(245,158,11,0.35)',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.4 : 1,
                whiteSpace: 'nowrap',
                transition: 'all 0.15s',
              }}>
              {loading
                ? <span style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid rgba(245,158,11,0.3)', borderTopColor: '#f97316', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
                : <span style={{ fontSize: 15 }}>↺</span>
              }
              Regenerate Both Hooks
            </button>
          </div>
        </main>
      </div>
    </div>
  )
}
