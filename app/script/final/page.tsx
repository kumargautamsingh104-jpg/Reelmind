'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useReelMind, Message } from '@/context/ReelMindContext'
import ScriptBox from '@/components/ScriptBox'
import DesktopSidebar from '@/components/DesktopSidebar'

export default function FinalScriptPage() {
  const router = useRouter()
  const { question, audience, finalHook, finalAnswer, setFinalScript, p4Messages, addP4Message, setScriptId, selectedHook } = useReelMind()

  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [regenLoading, setRegenLoading] = useState(false)
  const [error, setError] = useState('')
  const [chatOpen, setChatOpen] = useState(false)

  // Pending suggestion from AI — shown below script, not yet applied
  const [pendingHook, setPendingHook] = useState('')
  const [pendingAnswer, setPendingAnswer] = useState('')
  const [hasPending, setHasPending] = useState(false)

  const inputRef = useRef<HTMLTextAreaElement>(null)
  const pendingRef = useRef<HTMLDivElement>(null)

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const userMsg: Message = { role: 'user', content: input.trim() }
    addP4Message(userMsg)
    setInput('')
    setLoading(true)
    setStreamingContent('')
    setHasPending(false)
    setPendingHook('')
    setPendingAnswer('')

    try {
      const res = await fetch('/api/chat/p4', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hook: finalHook, answer: finalAnswer, messages: [...p4Messages, userMsg] }),
      })
      if (!res.ok || !res.body) throw new Error()
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let full = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        full += decoder.decode(value, { stream: true })
        setStreamingContent(full)
      }
      setStreamingContent('')
      addP4Message({ role: 'assistant', content: full })

      // Parse into pending suggestion
      const hookMatch = full.match(/HOOK:\s*(.+?)(?:\n|$)/i)
      const answerMatch = full.match(/ANSWER:\s*([\s\S]+)/i)
      const ph = hookMatch?.[1]?.trim() || ''
      const pa = answerMatch?.[1]?.trim() || ''
      if (ph || pa) {
        setPendingHook(ph || finalHook)
        setPendingAnswer(pa || finalAnswer)
        setHasPending(true)
        setTimeout(() => pendingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
      }
    } catch {
      setStreamingContent('')
      addP4Message({ role: 'assistant', content: 'Something went wrong. Try again.' })
    } finally {
      setLoading(false)
    }
  }

  const handleApplyPending = () => {
    setFinalScript(pendingHook, pendingAnswer)
    setHasPending(false)
    setPendingHook('')
    setPendingAnswer('')
    setChatOpen(false)
  }

  const handleDiscardPending = () => {
    setHasPending(false)
    setPendingHook('')
    setPendingAnswer('')
  }

  const handleRegenerate = async () => {
    if (regenLoading) return
    setRegenLoading(true); setError('')
    try {
      const res = await fetch('/api/generate/answer', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, audience }),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setFinalScript(selectedHook || finalHook, data.answer)
    } catch { setError('Regenerate failed. Try again.') }
    finally { setRegenLoading(false) }
  }

  const handleCreate = async () => {
    if (saving) return
    setSaving(true); setError('')
    try {
      const res = await fetch('/api/scripts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, hook: finalHook, answer: finalAnswer, full_script: `${finalHook}\n\n${finalAnswer}` }),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setScriptId(data.id); router.push('/audio')
    } catch { setError('Failed to save. Try again.') }
    finally { setSaving(false) }
  }

  const toggleChat = () => {
    setChatOpen(v => !v)
    if (!chatOpen) setTimeout(() => inputRef.current?.focus(), 80)
  }

  return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main" style={{ background: '#f0f4ff', overflow: 'hidden' }}>

        {/* ── Header ── */}
        <header className="shrink-0 relative flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
          <Link href="/script/chat"
            className="w-9 h-9 flex items-center justify-center transition-colors"
            style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b' }}>←</Link>
          <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center">
            <span className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Final Script</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#8b5cf6' }}>P4 · Polish</span>
          </div>
          <div className="w-9" />
        </header>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3" style={{ minHeight: 0 }}>

          {error && (
            <div className="px-4 py-3" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <p className="text-[13px]" style={{ color: '#dc2626' }}>{error}</p>
            </div>
          )}

          {/* Current script boxes */}
          <ScriptBox label="Hook" value={finalHook} onChange={v => setFinalScript(v, finalAnswer)} />
          <ScriptBox label="Answer" value={finalAnswer} onChange={v => setFinalScript(finalHook, v)} minHeight="200px" />

          {/* ── Inline AI chat input (appears below script when Chat is open) ── */}
          {chatOpen && (
            <div className="flex flex-col gap-2 pt-1">
              <div className="flex gap-2 items-end"
                style={{ background: '#ffffff', border: '1.5px solid #8b5cf6', padding: '10px 12px' }}>
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
                  placeholder="Make it more human... Add energy... Fix the sequence..."
                  rows={2}
                  disabled={loading}
                  className="flex-1 resize-none text-[13px] outline-none bg-transparent"
                  style={{ color: '#0f172a', lineHeight: '1.5' }}
                />
                <button
                  onClick={handleSend}
                  disabled={loading || !input.trim()}
                  className="flex items-center justify-center w-9 h-9 shrink-0 transition-all active:scale-95 disabled:opacity-30"
                  style={{ background: 'linear-gradient(135deg, #8b5cf6, #6366f1)', color: 'white' }}>
                  {loading
                    ? <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    : <span className="text-[16px]">↑</span>}
                </button>
              </div>
              <p className="text-[11px] text-center" style={{ color: '#94a3b8' }}>
                AI will suggest a revised script below — you can apply or discard it
              </p>
            </div>
          )}

          {/* ── Streaming preview ── */}
          {loading && streamingContent && (
            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: '#8b5cf6' }}>
                ✦ AI is writing...
              </p>
              <div className="px-4 py-3 text-[13px] leading-relaxed whitespace-pre-wrap"
                style={{ background: 'rgba(139,92,246,0.04)', border: '1px solid rgba(139,92,246,0.2)', color: '#374151' }}>
                {streamingContent}
              </div>
            </div>
          )}

          {/* ── Pending suggestion — shown below script, not applied yet ── */}
          {hasPending && (
            <div ref={pendingRef} className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: '#8b5cf6' }}>
                  ✦ AI Suggestion
                </p>
                <button onClick={handleDiscardPending}
                  className="text-[11px]" style={{ color: '#94a3b8' }}>✕ Discard</button>
              </div>

              {/* Suggested Hook */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#6366f1' }}>Hook</span>
                <div className="px-4 py-3 text-[13px] leading-relaxed"
                  style={{ background: 'rgba(99,102,241,0.04)', border: '1px solid rgba(99,102,241,0.2)', color: '#0f172a' }}>
                  {pendingHook}
                </div>
              </div>

              {/* Suggested Answer */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#6366f1' }}>Answer</span>
                <div className="px-4 py-3 text-[13px] leading-relaxed whitespace-pre-wrap"
                  style={{ background: 'rgba(99,102,241,0.04)', border: '1px solid rgba(99,102,241,0.2)', color: '#0f172a' }}>
                  {pendingAnswer}
                </div>
              </div>

              {/* Apply button */}
              <button onClick={handleApplyPending}
                className="w-full py-3 font-bold text-[14px] transition-all active:scale-95"
                style={{ background: 'linear-gradient(135deg, #8b5cf6, #6366f1)', color: 'white', boxShadow: '0 4px 14px rgba(99,102,241,0.3)' }}>
                ✓ Apply to Script
              </button>
            </div>
          )}

          {/* bottom padding so footer doesn't overlap */}
          <div className="h-2 shrink-0" />
        </div>

        {/* ── Sticky footer — 3 equal buttons ── */}
        <div className="shrink-0 px-5 py-3 flex gap-2" style={{ borderTop: '1px solid #e2e8f0', background: '#ffffff' }}>

          {/* ↺ Regen */}
          <button onClick={handleRegenerate} disabled={regenLoading}
            className="flex-1 flex items-center justify-center gap-1.5 py-3.5 font-bold text-[13px] transition-all active:scale-95 disabled:opacity-30"
            style={{ background: 'linear-gradient(135deg, #f59e0b, #f97316)', color: 'white', boxShadow: '0 3px 12px rgba(245,158,11,0.35)' }}>
            {regenLoading
              ? <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              : <>↺ <span className="text-[12px]">Regen</span></>}
          </button>

          {/* CREATE → */}
          <button onClick={handleCreate} disabled={saving || !finalHook || !finalAnswer}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 font-extrabold text-[14px] transition-all active:scale-95 disabled:opacity-30"
            style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)', color: 'white', boxShadow: '0 4px 18px rgba(99,102,241,0.35)', letterSpacing: '0.02em' }}>
            {saving
              ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Saving...</>
              : 'CREATE →'}
          </button>

          {/* ✦ Chat toggle */}
          <button onClick={toggleChat}
            className="flex-1 flex items-center justify-center gap-1 py-3.5 font-bold text-[13px] transition-all active:scale-95"
            style={{
              background: chatOpen
                ? 'linear-gradient(135deg, #7c3aed, #6d28d9)'
                : 'linear-gradient(135deg, #8b5cf6, #a78bfa)',
              color: 'white',
              boxShadow: '0 3px 12px rgba(139,92,246,0.35)',
            }}>
            {chatOpen ? '✕ Close' : '✦ Chat'}
          </button>

        </div>

      </div>
    </div>
  )
}
