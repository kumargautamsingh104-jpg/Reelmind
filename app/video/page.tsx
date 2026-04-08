'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useReelMind } from '@/context/ReelMindContext'
import DesktopSidebar from '@/components/DesktopSidebar'

type Status = 'idle' | 'submitting' | 'rendering' | 'ready' | 'error'

export default function VideoPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black flex items-center justify-center text-white">Loading...</div>}>
      <VideoPageInner />
    </Suspense>
  )
}

function VideoPageInner() {
  const { audioUrl, finalHook, finalAnswer, scriptId, question, setVideoUrl } = useReelMind()
  const searchParams = useSearchParams()

  // Query params act as fallback when navigating from history page (Zustand state is empty)
  const qAudioUrl = searchParams.get('audio_url') ?? null
  const qHook = searchParams.get('hook') ?? null

  // Effective values: Zustand state takes priority, query params as fallback
  const effectiveAudioUrl = audioUrl || qAudioUrl
  const effectiveHook = finalHook || qHook || ''
  const effectiveAnswer = finalAnswer || ''

  const [status, setStatus] = useState<Status>('idle')
  const [videoId, setVideoId] = useState<string | null>(null)
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null)
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const [dbVideoId, setDbVideoId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [elapsed, setElapsed] = useState(0)

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Elapsed timer while rendering
  useEffect(() => {
    if (status === 'rendering') {
      setElapsed(0)
      timerRef.current = setInterval(() => setElapsed(s => s + 1), 1000)
    } else {
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [status])

  // Cleanup poll on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [])

  const startPolling = (vid: string, dbId: string | null) => {
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/video/status?video_id=${vid}`)
        if (!res.ok) return
        const data = await res.json()

        if (data.status === 'completed' && data.video_url) {
          if (pollRef.current) clearInterval(pollRef.current)
          setLocalVideoUrl(data.video_url)
          setThumbnailUrl(data.thumbnail_url ?? null)
          setVideoUrl(data.video_url)
          setStatus('ready')

          // Update DB record
          if (dbId) {
            await fetch('/api/videos', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: dbId,
                video_url: data.video_url,
                thumbnail_url: data.thumbnail_url ?? null,
                status: 'video_ready',
              }),
            })
          }
        } else if (data.status === 'failed') {
          if (pollRef.current) clearInterval(pollRef.current)
          const errCode = data.heygenError?.code || ''
          const detail = data.heygenError?.message || data.heygenError?.detail || ''
          let friendlyMsg = 'HeyGen failed to generate the video. Please try again.'
          if (errCode === 'MOVIO_PAYMENT_INSUFFICIENT_CREDIT' || detail.toLowerCase().includes('insufficient credit')) {
            friendlyMsg = '⚠️ Insufficient HeyGen credits. Please top up your HeyGen account at heygen.com to generate videos.'
          } else if (detail) {
            friendlyMsg = `HeyGen error: ${detail}`
          }
          setError(friendlyMsg)
          setStatus('error')
        }
        // else still 'processing' — keep polling
      } catch {
        // network hiccup — keep polling
      }
    }, 5000)
  }

  const handleCreate = async () => {
    if (!effectiveHook && !effectiveAnswer) {
      setError('No script found. Please complete the script first.')
      setStatus('error')
      return
    }
    setStatus('submitting')
    setError('')

    try {
      // 1. Submit to HeyGen
      const res = await fetch('/api/video/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hook: effectiveHook, answer: effectiveAnswer }),
      })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error || 'Failed to start video generation')
      }
      const { video_id } = await res.json()
      setVideoId(video_id)

      // 2. Save initial DB record
      let dbId: string | null = null
      try {
        const dbRes = await fetch('/api/videos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            script_id: scriptId ?? null,
            question: question || '',
            hook: effectiveHook || '',
            audio_url: effectiveAudioUrl,
            status: 'rendering',
          }),
        })
        if (dbRes.ok) {
          const dbData = await dbRes.json()
          dbId = dbData.id ?? null
          setDbVideoId(dbId)
        }
      } catch { /* non-critical */ }

      // 3. Start polling
      setStatus('rendering')
      startPolling(video_id, dbId)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to start video generation')
      setStatus('error')
    }
  }

  const handleRetry = () => {
    if (pollRef.current) clearInterval(pollRef.current)
    setVideoId(null)
    setLocalVideoUrl(null)
    setThumbnailUrl(null)
    setError('')
    setDbVideoId(null)
    setStatus('idle')
  }

  const formatElapsed = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main" style={{ background: '#f0f4ff', overflow: 'hidden' }}>

        {/* ── Header ── */}
        <header className="shrink-0 relative flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
          <Link href="/audio"
            className="w-9 h-9 flex items-center justify-center transition-colors"
            style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b' }}>←</Link>
          <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center">
            <span className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Video</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#ec4899' }}>P6 · Video</span>
          </div>
          <div className="w-9" />
        </header>

        {/* ── Script preview strip ── */}
        {(effectiveHook || effectiveAnswer) && (
          <div className="shrink-0 px-5 py-3"
            style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff', maxHeight: '18vh', overflowY: 'auto' }}>
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-2" style={{ color: '#f9a8d4' }}>Script</p>
            {effectiveHook && (
              <p className="text-[12px] font-semibold leading-relaxed" style={{ color: '#0f172a' }}>{effectiveHook}</p>
            )}
            {effectiveAnswer && (
              <p className="text-[12px] leading-relaxed mt-1" style={{ color: '#475569' }}>{effectiveAnswer}</p>
            )}
          </div>
        )}

        {/* ── Main zone ── */}
        <div className="flex-1 flex flex-col items-center justify-center px-6 gap-6" style={{ minHeight: 0, overflowY: 'auto' }}>

          {/* IDLE */}
          {status === 'idle' && (
            <>
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="w-16 h-16 flex items-center justify-center text-3xl"
                  style={{ background: 'rgba(236,72,153,0.08)', border: '1.5px solid rgba(236,72,153,0.2)' }}>
                  🎬
                </div>
                <div>
                  <p className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Ready to create video</p>
                  <p className="text-[12px] mt-1" style={{ color: '#94a3b8' }}>HeyGen avatar · 1080×1920 · ~1–3 min</p>
                </div>
              </div>
              <button
                onClick={handleCreate}
                className="w-full max-w-sm flex items-center justify-center gap-2 py-4 font-extrabold text-[15px] transition-all active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                  color: 'white', border: 'none',
                  boxShadow: '0 4px 18px rgba(236,72,153,0.35)',
                  letterSpacing: '0.02em', cursor: 'pointer',
                }}>
                🎬 Create Video →
              </button>
            </>
          )}

          {/* SUBMITTING */}
          {status === 'submitting' && (
            <div className="flex flex-col items-center gap-4 text-center">
              <span className="w-10 h-10 rounded-full border-4 border-pink-200 border-t-pink-500 animate-spin" />
              <div>
                <p className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Submitting to HeyGen...</p>
                <p className="text-[12px] mt-1" style={{ color: '#94a3b8' }}>Sending your audio to the avatar engine</p>
              </div>
            </div>
          )}

          {/* RENDERING */}
          {status === 'rendering' && (
            <div className="flex flex-col items-center gap-5 text-center">
              <div className="flex items-end gap-1.5" style={{ height: 52 }}>
                {[0.4, 0.7, 1, 0.6, 0.9, 0.5, 1, 0.7, 0.4, 0.8, 0.6, 1].map((h, i) => (
                  <div key={i} style={{
                    width: 6, height: `${h * 100}%`,
                    background: 'linear-gradient(180deg, #ec4899, #8b5cf6)',
                    animation: 'waveBar 1.4s ease-in-out infinite',
                    animationDelay: `${i * 0.11}s`,
                  }} />
                ))}
              </div>
              <style>{`@keyframes waveBar{0%,100%{transform:scaleY(0.3);opacity:0.4}50%{transform:scaleY(1);opacity:1}}`}</style>

              <div>
                <p className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>HeyGen is rendering your video...</p>
                <p className="text-[12px] mt-1" style={{ color: '#94a3b8' }}>Usually takes 1–3 minutes · {formatElapsed(elapsed)}</p>
              </div>

              <div className="flex gap-2">
                {[0, 1, 2].map(i => (
                  <span key={i} style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: 'linear-gradient(135deg,#ec4899,#8b5cf6)',
                    display: 'inline-block',
                    animation: 'bounce 1.2s ease infinite',
                    animationDelay: `${i * 0.2}s`,
                  }} />
                ))}
              </div>
              <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`}</style>

              <p className="text-[11px]" style={{ color: '#cbd5e1' }}>
                Polling every 5s · {videoId?.slice(0, 16)}...
              </p>
            </div>
          )}

          {/* READY */}
          {status === 'ready' && localVideoUrl && (
            <div className="w-full flex flex-col items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1.5"
                style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="6" stroke="#10b981" strokeWidth="1.5" />
                  <path d="M4.5 7L6.5 9L9.5 5" stroke="#10b981" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="text-[12px] font-semibold" style={{ color: '#10b981' }}>Video ready!</span>
              </div>
              <video
                src={localVideoUrl}
                poster={thumbnailUrl ?? undefined}
                controls
                playsInline
                style={{
                  width: '100%',
                  maxWidth: 320,
                  maxHeight: '50vh',
                  background: '#000',
                  border: '1.5px solid #e2e8f0',
                }}
              />
              {/* Download button */}
              <a
                href={localVideoUrl}
                download="reel.mp4"
                className="w-full max-w-xs flex items-center justify-center gap-2 py-3 font-bold text-[14px] transition-all active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                  color: 'white',
                  textDecoration: 'none',
                  border: 'none',
                  boxShadow: '0 3px 12px rgba(99,102,241,0.3)',
                  letterSpacing: '0.02em',
                }}>
                ⬇ Download Reel
              </a>
            </div>
          )}

          {/* ERROR */}
          {status === 'error' && (
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="w-14 h-14 flex items-center justify-center text-2xl"
                style={{ background: 'rgba(239,68,68,0.08)', border: '1.5px solid rgba(239,68,68,0.2)' }}>
                ⚠️
              </div>
              <div>
                <p className="font-semibold text-[14px]" style={{ color: '#dc2626' }}>Video generation failed</p>
                <p className="text-[12px] mt-1" style={{ color: '#94a3b8' }}>{error}</p>
              </div>
              <button onClick={handleRetry}
                className="px-6 py-2.5 font-semibold text-[13px] transition-all active:scale-95"
                style={{ background: 'linear-gradient(135deg, #ec4899, #8b5cf6)', color: '#fff', border: 'none', cursor: 'pointer', boxShadow: '0 2px 8px rgba(236,72,153,0.3)' }}>
                ↺ Try Again
              </button>
            </div>
          )}

        </div>

        {/* ── Footer ── */}
        <div className="shrink-0 px-5 py-3" style={{ borderTop: '1px solid #e2e8f0', background: '#ffffff' }}>
          {status === 'ready' ? (
            <a
              href="/history/videos"
              className="w-full flex items-center justify-center gap-2 py-4 font-extrabold text-[16px] transition-all active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: 'white', textDecoration: 'none',
                boxShadow: '0 4px 18px rgba(16,185,129,0.3)',
                letterSpacing: '0.02em',
                display: 'flex',
              }}>
              ✓ Done · View All Videos →
            </a>
          ) : (
            <button
              disabled
              className="w-full flex items-center justify-center gap-2 py-4 font-extrabold text-[16px] disabled:opacity-30"
              style={{
                background: 'linear-gradient(135deg, #94a3b8, #64748b)',
                color: 'white', border: 'none',
                cursor: 'not-allowed',
                letterSpacing: '0.02em',
              }}>
              {(status === 'rendering' || status === 'submitting')
                ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Generating...</>
                : 'Create Video First'}
            </button>
          )}
        </div>

      </div>
    </div>
  )
}
