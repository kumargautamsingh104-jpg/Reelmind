'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useReelMind, Message } from '@/context/ReelMindContext'
import DesktopSidebar from '@/components/DesktopSidebar'
import ChatInterface from '@/components/ChatInterface'

type Status = 'idle' | 'generating' | 'ready' | 'regenerating' | 'error'

export default function AudioPage() {
  const router = useRouter()
  const {
    finalHook, finalAnswer, question, scriptId, audioUrl,
    setAudioUrl, setFinalScript,
    audioMessages, addAudioMessage,
  } = useReelMind()

  const [status, setStatus] = useState<Status>('idle')
  const [localAudioUrl, setLocalAudioUrl] = useState<string | null>(null)
  const [localHook, setLocalHook] = useState(finalHook)
  const [localAnswer, setLocalAnswer] = useState(finalAnswer)

  // ── Restore persisted audio on mount ──────────────────────────
  // If the user previously finalized audio (persistent URL in Zustand/localStorage),
  // auto-load it so they don't have to regenerate from scratch.
  useEffect(() => {
    if (audioUrl && !audioUrl.startsWith('blob:') && !localAudioUrl) {
      setLocalAudioUrl(audioUrl)
      setStatus('ready')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [finalized, setFinalized] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')

  const wordCount = [localHook, localAnswer].join(' ').trim().split(/\s+/).filter(Boolean).length

  // ── Generate audio ─────────────────────────────────────────────
  const generateAudio = async (textOverride?: string) => {
    const isRegen = status === 'ready'
    setStatus(isRegen ? 'regenerating' : 'generating')
    setError('')
    try {
      const combined = [localHook, localAnswer].filter(Boolean).join('\n\n')
      const text = textOverride ?? (combined || 'No script available.')
      const res = await fetch('/api/audio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      if (!res.ok) {
        let err = { error: 'Generation failed' }
        try { err = await res.json() } catch { /* ignore */ }
        throw new Error(err.error || 'Generation failed')
      }
      const buffer = await res.arrayBuffer()
      const blob = new Blob([buffer], { type: 'audio/mpeg' })
      const url = URL.createObjectURL(blob)
      setLocalAudioUrl(url)
      setAudioUrl(url)
      setStatus('ready')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to generate audio')
      setStatus('error')
    }
  }

  // ── Chat send ──────────────────────────────────────────────────
  const handleChatSend = async () => {
    if (!chatInput.trim() || chatLoading) return
    const userMsg: Message = { role: 'user', content: chatInput.trim() }
    addAudioMessage(userMsg)
    setChatInput('')
    setChatLoading(true)
    setStreamingContent('')
    try {
      const res = await fetch('/api/chat/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hook: localHook,
          answer: localAnswer,
          messages: [...audioMessages, userMsg],
        }),
      })
      if (!res.ok || !res.body) throw new Error('Chat failed')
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
      addAudioMessage({ role: 'assistant', content: full })
    } catch {
      setStreamingContent('')
      addAudioMessage({ role: 'assistant', content: 'Something went wrong. Try again.' })
    } finally {
      setChatLoading(false)
    }
  }

  // ── Apply AI suggestion + regenerate ──────────────────────────
  const handleApplyAndRegenerate = (content: string) => {
    // First line = hook, rest = answer
    const lines = content.split('\n').map(l => l.trim()).filter(Boolean)
    const newHook = lines[0] || localHook
    const newAnswer = lines.slice(1).join('\n').trim() || localAnswer
    setLocalHook(newHook)
    setLocalAnswer(newAnswer)
    generateAudio(`${newHook}\n\n${newAnswer}`)
  }

  // ── Shared: upload audio + update Zustand + save DB ─────────
  const persistAudio = async (): Promise<string> => {
    if (!localAudioUrl) throw new Error('No audio to save')
    let persistentAudioUrl = localAudioUrl
    try {
      const blobRes = await fetch(localAudioUrl)
      const audioBuffer = await blobRes.arrayBuffer()
      const uploadRes = await fetch('/api/audio/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'audio/mpeg' },
        body: audioBuffer,
      })
      if (uploadRes.ok) {
        const uploadData = await uploadRes.json()
        if (uploadData.url) {
          persistentAudioUrl = uploadData.url
          setAudioUrl(persistentAudioUrl)
        }
      }
    } catch { /* non-critical — fall back to blob URL */ }
    setFinalScript(localHook, localAnswer)
    await fetch('/api/videos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        script_id: scriptId || null,
        question: question || '',
        hook: localHook || '',
        audio_url: persistentAudioUrl,
        status: 'audio_ready',
      }),
    })
    return persistentAudioUrl
  }

  // ── Finalize — saves audio to DB and STAYS on /audio ─────────
  const handleFinalize = async () => {
    if (saving || !localAudioUrl) return
    setSaving(true)
    setError('')
    setFinalized(false)
    try {
      await persistAudio()
      setFinalized(true)
    } catch {
      setError('Failed to save. Try again.')
    } finally {
      setSaving(false)
    }
  }

  // ── Create Video — saves then navigates to /video ────────────
  const handleCreateVideo = async () => {
    if (saving || !localAudioUrl) return
    setSaving(true)
    setError('')
    try {
      await persistAudio()
      router.push('/video')
    } catch {
      setError('Failed to save. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main" style={{ background: '#f0f4ff', overflow: 'hidden' }}>

        {/* ── ZONE 1: Header ── */}
        <header className="shrink-0 relative flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
          <Link href="/script/final"
            className="w-9 h-9 flex items-center justify-center transition-colors"
            style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b' }}>
            ←
          </Link>
          <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center">
            <span className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Audio Preview</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#06b6d4' }}>P5 · Voiceover</span>
          </div>
          <div className="w-9" />
        </header>

        {/* ── ZONE 2: Script preview (always visible, read-only) ── */}
        <div className="shrink-0 px-5 py-3 flex flex-col gap-2"
          style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff', maxHeight: '28vh', overflowY: 'auto' }}>
          <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#a5b4fc' }}>
            Script · {wordCount} words
          </p>
          {localHook && (
            <div className="px-3 py-2.5 text-[13px] leading-relaxed"
              style={{ background: '#f8faff', border: '1px solid #e2e8f0', color: '#0f172a', fontWeight: 600 }}>
              {localHook}
            </div>
          )}
          {localAnswer && (
            <div className="px-3 py-2.5 text-[13px] leading-relaxed"
              style={{ background: '#f8faff', border: '1px solid #e2e8f0', color: '#334155' }}>
              {localAnswer}
            </div>
          )}
        </div>

        {/* ── ZONE 3: Main area ── */}
        <div className="flex-1 overflow-hidden" style={{ minHeight: 0 }}>

          {/* IDLE — show generate button */}
          {status === 'idle' && (
            <div className="h-full flex flex-col items-center justify-center px-6 gap-6">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="w-16 h-16 flex items-center justify-center text-3xl"
                  style={{ background: 'rgba(99,102,241,0.08)', border: '1.5px solid rgba(99,102,241,0.18)' }}>
                  🎙️
                </div>
                <div>
                  <p className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Ready to generate voiceover</p>
                  <p className="text-[12px] mt-1" style={{ color: '#94a3b8' }}>Arnav&apos;s voice · Eleven v3 · ~10 sec</p>
                </div>
              </div>
              <button
                onClick={() => generateAudio()}
                className="w-full max-w-sm flex items-center justify-center gap-2 py-4 font-extrabold text-[15px] transition-all active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                  color: 'white', border: 'none', borderRadius: 0,
                  boxShadow: '0 4px 18px rgba(99,102,241,0.35)',
                  cursor: 'pointer', letterSpacing: '0.02em',
                }}>
                🎙️ Generate Voice
              </button>
            </div>
          )}

          {/* GENERATING */}
          {status === 'generating' && (
            <div className="h-full flex flex-col items-center justify-center px-6 gap-5">
              <div className="flex items-end gap-1.5" style={{ height: 48 }}>
                {[0.4, 0.7, 1, 0.7, 0.5, 0.9, 0.6, 1, 0.4, 0.8].map((h, i) => (
                  <div key={i} style={{
                    width: 6, height: `${h * 100}%`,
                    background: 'linear-gradient(180deg, #6366f1, #818cf8)',
                    animation: 'waveBar 1.2s ease-in-out infinite',
                    animationDelay: `${i * 0.12}s`, borderRadius: 0,
                  }} />
                ))}
              </div>
              <style>{`@keyframes waveBar { 0%,100%{transform:scaleY(0.4);opacity:0.5} 50%{transform:scaleY(1);opacity:1} }`}</style>
              <div className="text-center">
                <p className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Generating voiceover...</p>
                <p className="text-[12px] mt-1" style={{ color: '#94a3b8' }}>Using Arnav&apos;s voice · This takes ~10 seconds</p>
              </div>
              <div className="flex gap-2">
                {[0,1,2].map(i => (
                  <span key={i} style={{ width:8, height:8, borderRadius:'50%', background:'#6366f1', display:'inline-block', animation:'bounce 1.2s ease infinite', animationDelay:`${i*0.2}s` }} />
                ))}
              </div>
            </div>
          )}

          {/* READY — audio player + chat */}
          {(status === 'ready' || status === 'regenerating') && localAudioUrl && (
            <div className="h-full flex flex-col overflow-hidden">

              {/* Audio player section */}
              <div className="shrink-0 px-5 py-4 flex flex-col gap-3"
                style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>

                {/* Status badge */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 px-3 py-1.5"
                    style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="7" r="6" stroke="#10b981" strokeWidth="1.5"/>
                      <path d="M4.5 7L6.5 9L9.5 5" stroke="#10b981" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="text-[12px] font-semibold" style={{ color: '#10b981' }}>
                      {status === 'regenerating' ? 'Regenerating...' : 'Voiceover ready'}
                    </span>
                  </div>
                  {status === 'regenerating' && (
                    <span className="w-4 h-4 rounded-full border-2 border-indigo-200 border-t-indigo-500 animate-spin" />
                  )}
                </div>

                {/* Waveform + player */}
                <div className="flex items-end gap-0.5 px-1" style={{ height: 28, opacity: 0.35 }}>
                  {[0.3,0.6,0.9,0.5,0.8,1,0.7,0.4,0.9,0.6,0.3,0.7,1,0.5,0.8,0.4,0.6,0.9,0.5,0.7].map((h, i) => (
                    <div key={i} style={{ flex:1, height:`${h*100}%`, background:'#6366f1', borderRadius:0 }} />
                  ))}
                </div>
                <div style={{ border: '1.5px solid #e2e8f0', background: '#f8faff', padding: '10px 12px' }}>
                  <audio controls src={localAudioUrl} style={{ width: '100%', outline: 'none' }} preload="auto" />
                </div>

                {/* Download Voice button — only when fully ready, not while regenerating */}
                {status === 'ready' && (
                  <a
                    href={localAudioUrl ?? '#'}
                    download="voiceover.mp3"
                    className="flex items-center justify-center gap-2 font-bold text-[12px] transition-all active:scale-95"
                    style={{
                      padding: '9px 0', color: '#ffffff',
                      background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                      textDecoration: 'none', letterSpacing: '0.02em',
                      boxShadow: '0 2px 8px rgba(99,102,241,0.25)',
                    }}>
                    ⬇ Download Voice
                  </a>
                )}
              </div>

              {/* Chat section — refine with AI */}
              <div className="flex-1 overflow-hidden flex flex-col" style={{ minHeight: 0 }}>
                <div className="shrink-0 flex items-center gap-3 px-5 py-2"
                  style={{ borderBottom: '1px solid #f1f5f9', background: '#f8faff' }}>
                  <div className="flex-1 h-px" style={{ background: '#e2e8f0' }} />
                  <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#a78bfa' }}>
                    Refine with AI
                  </span>
                  <div className="flex-1 h-px" style={{ background: '#e2e8f0' }} />
                </div>
                <div className="flex-1 overflow-hidden" style={{ minHeight: 0 }}>
                  <ChatInterface
                    messages={audioMessages}
                    input={chatInput}
                    onInputChange={setChatInput}
                    onSend={handleChatSend}
                    loading={chatLoading}
                    streamingContent={streamingContent}
                    onFinalize={handleApplyAndRegenerate}
                    finalizeLabel="↑ Apply & Regenerate"
                    placeholder="Make it punchier... add a pause... more conversational..."
                  />
                </div>
              </div>
            </div>
          )}

          {/* ERROR */}
          {status === 'error' && (
            <div className="h-full flex flex-col items-center justify-center px-6 gap-4">
              <div className="w-14 h-14 flex items-center justify-center text-2xl"
                style={{ background: 'rgba(239,68,68,0.08)', border: '1.5px solid rgba(239,68,68,0.2)' }}>
                ⚠️
              </div>
              <div className="text-center">
                <p className="font-semibold text-[14px]" style={{ color: '#dc2626' }}>Generation failed</p>
                <p className="text-[12px] mt-1" style={{ color: '#94a3b8' }}>{error}</p>
              </div>
              <button onClick={() => generateAudio()}
                className="px-6 py-2.5 font-semibold text-[13px] transition-all active:scale-95"
                style={{ background: 'linear-gradient(135deg, #6366f1, #818cf8)', color: '#ffffff', border: 'none', borderRadius: 0, cursor: 'pointer', boxShadow: '0 2px 8px rgba(99,102,241,0.3)' }}>
                Try Again
              </button>
            </div>
          )}
        </div>

        {/* ── ZONE 4: Footer ── */}
        <div className="shrink-0 px-5 py-3" style={{ borderTop: '1px solid #e2e8f0', background: '#ffffff' }}>
          {error && status === 'error' ? null : status === 'ready' ? (
            /* Two equal buttons when audio is ready */
            <div className="flex flex-col gap-2">
              {/* Show saved confirmation inline after Finalize */}
              {finalized && (
                <div className="flex items-center justify-between px-3 py-2"
                  style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}>
                  <span className="text-[12px] font-semibold" style={{ color: '#10b981' }}>
                    ✓ Audio saved to history
                  </span>
                  <a href="/history/audio"
                    className="text-[11px] font-semibold"
                    style={{ color: '#6366f1', textDecoration: 'none' }}>
                    View Audio →
                  </a>
                </div>
              )}
              <div className="flex gap-2">
                <button
                  onClick={handleFinalize}
                  disabled={saving || finalized}
                  className="flex-1 flex items-center justify-center gap-2 py-4 font-extrabold text-[15px] transition-all active:scale-95 disabled:opacity-50"
                  style={{
                    background: finalized
                      ? 'linear-gradient(135deg, #10b981, #059669)'
                      : 'linear-gradient(135deg, #10b981, #059669)',
                    color: 'white', border: 'none', borderRadius: 0,
                    cursor: (saving || finalized) ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 18px rgba(16,185,129,0.3)',
                    letterSpacing: '0.02em',
                  }}>
                  {saving
                    ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Saving...</>
                    : finalized ? '✓ Saved' : '✓ Finalize'}
                </button>
                <button
                  onClick={handleCreateVideo}
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 py-4 font-extrabold text-[15px] transition-all active:scale-95 disabled:opacity-50"
                  style={{
                    background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                    color: 'white', border: 'none', borderRadius: 0,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 18px rgba(236,72,153,0.35)',
                    letterSpacing: '0.02em',
                  }}>
                  {saving
                    ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Saving...</>
                    : '🎬 Create Video →'}
                </button>
              </div>
            </div>
          ) : (
            /* Single disabled button when not ready */
            <button
              disabled
              className="w-full flex items-center justify-center gap-2 py-4 font-extrabold text-[16px] disabled:opacity-30"
              style={{
                background: 'linear-gradient(135deg, #94a3b8, #64748b)',
                color: 'white', border: 'none', borderRadius: 0,
                cursor: 'not-allowed', letterSpacing: '0.02em',
              }}>
              {status === 'generating' || status === 'regenerating'
                ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Generating...</>
                : 'Generate Voice First'}
            </button>
          )}
        </div>

      </div>
    </div>
  )
}
