'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import DesktopSidebar from '@/components/DesktopSidebar'

interface AudioEntry {
  id: string
  script_id: string | null
  question: string
  hook: string
  audio_url: string | null
  video_url: string | null
  thumbnail_url: string | null
  status: string
  created_at: string
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
}

function isToday(iso: string) {
  return new Date(iso).toDateString() === new Date().toDateString()
}

function isYesterday(iso: string) {
  const y = new Date(); y.setDate(y.getDate() - 1)
  return new Date(iso).toDateString() === y.toDateString()
}

function groupByDate(entries: AudioEntry[]) {
  const groups: Record<string, AudioEntry[]> = {}
  entries.forEach(e => {
    const key = formatDate(e.created_at)
    if (!groups[key]) groups[key] = []
    groups[key].push(e)
  })
  return groups
}

function dateLabel(key: string, entries: AudioEntry[]) {
  if (isToday(entries[0].created_at)) return 'Today'
  if (isYesterday(entries[0].created_at)) return 'Yesterday'
  return key
}

const STATUS_BADGE: Record<string, { label: string; bg: string; color: string; border: string }> = {
  audio_ready: { label: '🎙 Audio Ready', bg: 'rgba(99,102,241,0.08)',  color: '#6366f1', border: 'rgba(99,102,241,0.25)' },
  video_ready: { label: '✅ Video Ready', bg: 'rgba(16,185,129,0.08)',  color: '#10b981', border: 'rgba(16,185,129,0.25)' },
  rendering:   { label: '⚙️ Rendering',  bg: 'rgba(59,130,246,0.08)',  color: '#3b82f6', border: 'rgba(59,130,246,0.25)' },
  processing:  { label: '⚙️ Processing', bg: 'rgba(59,130,246,0.08)',  color: '#3b82f6', border: 'rgba(59,130,246,0.25)' },
  done:        { label: '✅ Done',        bg: 'rgba(22,163,74,0.08)',   color: '#16a34a', border: 'rgba(22,163,74,0.25)' },
  failed:      { label: '❌ Failed',      bg: 'rgba(239,68,68,0.08)',   color: '#dc2626', border: 'rgba(239,68,68,0.25)' },
  pending:     { label: '⏳ Pending',     bg: 'rgba(245,158,11,0.08)',  color: '#d97706', border: 'rgba(245,158,11,0.25)' },
}

export default function AudioHistoryPage() {
  const [entries, setEntries] = useState<AudioEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // deletingId = card showing "Are you sure?" prompt
  const [deletingId, setDeletingId] = useState<string | null>(null)
  // deletingInProgress = card actively being deleted (spinner)
  const [deletingInProgress, setDeletingInProgress] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/videos')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) {
          setEntries(d.filter((e: AudioEntry) => !!e.audio_url))
        } else {
          setError('Failed to load audio entries')
        }
        setLoading(false)
      })
      .catch(() => { setError('Failed to load audio entries'); setLoading(false) })
  }, [])

  const handleDeleteConfirm = async (id: string) => {
    setDeletingInProgress(id)
    try {
      const res = await fetch('/api/videos', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (res.ok) {
        // Optimistically remove from state — no reload needed
        setEntries(prev => prev.filter(e => e.id !== id))
      }
    } catch {
      // silently fail — user can try again
    } finally {
      setDeletingInProgress(null)
      setDeletingId(null)
    }
  }

  const groups = groupByDate(entries)

  return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main">

        {/* Header */}
        <header className="shrink-0 relative flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
          <Link href="/" className="w-9 h-9 flex items-center justify-center"
            style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b' }}>←</Link>
          <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center">
            <span className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Audio</span>
            {entries.length > 0 && (
              <span className="text-[10px]" style={{ color: '#94a3b8' }}>
                {entries.length} voiceover{entries.length !== 1 ? 's' : ''}
              </span>
            )}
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
              <div style={{ padding: '20px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
                <p style={{ fontSize: 13, color: '#dc2626' }}>{error}</p>
              </div>

            ) : entries.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 12 }}>
                <span style={{ fontSize: 44 }}>🎙️</span>
                <p style={{ fontSize: 15, fontWeight: 500, color: '#94a3b8' }}>No voiceovers yet</p>
                <p style={{ fontSize: 13, color: '#cbd5e1', textAlign: 'center', maxWidth: 260 }}>
                  Generated audio will appear here once you complete the audio step.
                </p>
                <Link href="/audio" style={{
                  fontSize: 13, fontWeight: 600, padding: '10px 20px',
                  background: 'rgba(99,102,241,0.08)', color: '#6366f1',
                  border: '1px solid rgba(99,102,241,0.2)', textDecoration: 'none', marginTop: 4,
                }}>
                  Generate your first voiceover →
                </Link>
              </div>

            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {Object.entries(groups).map(([dateKey, dayEntries]) => (
                  <div key={dateKey}>
                    {/* Date group header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6366f1' }}>
                          {dateLabel(dateKey, dayEntries)}
                        </span>
                        <span style={{ fontSize: 11, color: '#cbd5e1', background: '#f1f5f9', border: '1px solid #e2e8f0', padding: '1px 8px' }}>
                          {dayEntries.length}
                        </span>
                      </div>
                      <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
                    </div>

                    {/* Audio card grid — equal-size cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
                      {dayEntries.map(entry => {
                        const badge = STATUS_BADGE[entry.status] || STATUS_BADGE.pending
                        const isConfirming = deletingId === entry.id
                        const isDeleting = deletingInProgress === entry.id
                        return (
                          <div key={entry.id} style={{
                            background: '#ffffff',
                            border: isConfirming ? '1.5px solid rgba(239,68,68,0.35)' : '1.5px solid #e2e8f0',
                            overflow: 'hidden',
                            boxShadow: '0 1px 6px rgba(99,102,241,0.06)',
                            display: 'flex', flexDirection: 'column',
                            opacity: isDeleting ? 0.45 : 1,
                            transition: 'opacity 0.2s ease, border-color 0.15s ease',
                          }}>

                            {/* Waveform decoration + audio player */}
                            <div style={{ padding: '14px 14px 10px 14px', background: 'linear-gradient(135deg, #f8faff 0%, #f0f4ff 100%)', borderBottom: '1px solid #e2e8f0' }}>
                              {/* Decorative waveform bars */}
                              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 22, marginBottom: 10, opacity: 0.5 }}>
                                {[0.3,0.7,1,0.5,0.9,0.6,0.4,0.8,1,0.6,0.3,0.7,0.9,0.5,0.8,0.4,0.6,1,0.5,0.7].map((h, i) => (
                                  <div key={i} style={{ flex: 1, height: `${h * 100}%`, background: '#6366f1', borderRadius: 0 }} />
                                ))}
                              </div>
                              {/* Inline audio player */}
                              <audio
                                controls
                                src={entry.audio_url ?? undefined}
                                preload="none"
                                style={{ width: '100%', outline: 'none', height: 32 }}
                              />
                            </div>

                            {/* Card body */}
                            <div style={{ padding: '12px 12px 10px 12px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                              {/* Top row: time + status */}
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ fontSize: 10, color: '#94a3b8' }}>{formatTime(entry.created_at)}</span>
                                <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', background: badge.bg, color: badge.color, border: '1px solid ' + badge.border, whiteSpace: 'nowrap' }}>
                                  {badge.label}
                                </span>
                              </div>

                              {/* Hook — 2 lines max */}
                              <p style={{
                                fontSize: 12, fontWeight: 700, color: '#0f172a', lineHeight: 1.45,
                                margin: 0, wordBreak: 'break-word',
                                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                              }}>
                                {entry.hook}
                              </p>

                              {/* Topic pill */}
                              <p style={{
                                fontSize: 11, color: '#64748b', lineHeight: 1.4,
                                background: '#f8faff', padding: '5px 8px', border: '1px solid #e2e8f0',
                                margin: 0, wordBreak: 'break-word',
                                display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                              }}>
                                {entry.question.split('\n')[0]}
                              </p>

                              {/* Action buttons — pushed to bottom */}
                              <div style={{ marginTop: 'auto', paddingTop: 4 }}>

                                {/* ── Confirmation row (shown when delete is clicked) ── */}
                                {isConfirming ? (
                                  <div style={{
                                    background: 'rgba(239,68,68,0.04)',
                                    border: '1px solid rgba(239,68,68,0.2)',
                                    padding: '8px 10px',
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6,
                                  }}>
                                    <span style={{ fontSize: 10, fontWeight: 600, color: '#dc2626', flexShrink: 0 }}>
                                      Are you sure?
                                    </span>
                                    <div style={{ display: 'flex', gap: 5 }}>
                                      <button
                                        onClick={() => handleDeleteConfirm(entry.id)}
                                        disabled={isDeleting}
                                        style={{
                                          padding: '4px 10px', fontSize: 10, fontWeight: 700,
                                          background: '#dc2626', color: '#ffffff',
                                          border: 'none', cursor: isDeleting ? 'not-allowed' : 'pointer',
                                          display: 'flex', alignItems: 'center', gap: 4,
                                        }}>
                                        {isDeleting
                                          ? <span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
                                          : '✓ Yes'}
                                      </button>
                                      <button
                                        onClick={() => setDeletingId(null)}
                                        disabled={isDeleting}
                                        style={{
                                          padding: '4px 10px', fontSize: 10, fontWeight: 700,
                                          background: '#f1f5f9', color: '#64748b',
                                          border: '1px solid #e2e8f0', cursor: 'pointer',
                                        }}>
                                        ✕ No
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  /* ── Normal button row ── */
                                  <div style={{ display: 'flex', gap: 6 }}>
                                    {/* Download audio */}
                                    <a
                                      href={entry.audio_url ?? '#'}
                                      download="voiceover.mp3"
                                      style={{
                                        flex: 1, padding: '6px 0', textAlign: 'center',
                                        fontSize: 10, fontWeight: 600, color: '#ffffff',
                                        background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                                        textDecoration: 'none', display: 'block',
                                      }}>
                                      ⬇ Download
                                    </a>

                                    {/* Watch video if available, else generate */}
                                    {entry.video_url ? (
                                      <a
                                        href={entry.video_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{
                                          flex: 1, padding: '6px 0', textAlign: 'center',
                                          fontSize: 10, fontWeight: 600, color: '#ffffff',
                                          background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                                          textDecoration: 'none', display: 'block',
                                        }}>
                                        ▶ Watch
                                      </a>
                                    ) : (
                                      <Link
                                        href={`/video?audio_url=${encodeURIComponent(entry.audio_url ?? '')}&hook=${encodeURIComponent(entry.hook ?? '')}`}
                                        style={{
                                          flex: 1, padding: '6px 0', textAlign: 'center',
                                          fontSize: 10, fontWeight: 600, color: '#ec4899',
                                          background: 'rgba(236,72,153,0.08)',
                                          border: '1px solid rgba(236,72,153,0.2)',
                                          textDecoration: 'none', display: 'block',
                                        }}>
                                        🎬 Make Video
                                      </Link>
                                    )}

                                    {/* Delete button */}
                                    <button
                                      onClick={() => setDeletingId(entry.id)}
                                      style={{
                                        padding: '6px 8px', fontSize: 12,
                                        background: 'rgba(239,68,68,0.06)',
                                        color: '#dc2626',
                                        border: '1px solid rgba(239,68,68,0.2)',
                                        cursor: 'pointer', flexShrink: 0,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                      }}
                                      title="Delete this voiceover">
                                      🗑
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Spin animation for delete spinner */}
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  )
}
