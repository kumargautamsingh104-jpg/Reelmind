'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import DesktopSidebar from '@/components/DesktopSidebar'

interface Video {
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

function groupByDate(videos: Video[]) {
  const groups: Record<string, Video[]> = {}
  videos.forEach(v => {
    const key = formatDate(v.created_at)
    if (!groups[key]) groups[key] = []
    groups[key].push(v)
  })
  return groups
}

function dateLabel(key: string, videos: Video[]) {
  if (isToday(videos[0].created_at)) return 'Today'
  if (isYesterday(videos[0].created_at)) return 'Yesterday'
  return key
}

const STATUS_BADGE: Record<string, { label: string; bg: string; color: string; border: string }> = {
  pending:      { label: '⏳ Pending',      bg: 'rgba(245,158,11,0.08)',  color: '#d97706', border: 'rgba(245,158,11,0.25)' },
  audio_ready:  { label: '🎙 Audio Ready',  bg: 'rgba(99,102,241,0.08)',  color: '#6366f1', border: 'rgba(99,102,241,0.25)' },
  rendering:    { label: '⚙️ Rendering',    bg: 'rgba(59,130,246,0.08)',  color: '#3b82f6', border: 'rgba(59,130,246,0.25)' },
  processing:   { label: '⚙️ Processing',   bg: 'rgba(59,130,246,0.08)',  color: '#3b82f6', border: 'rgba(59,130,246,0.25)' },
  video_ready:  { label: '✅ Video Ready',  bg: 'rgba(16,185,129,0.08)',  color: '#10b981', border: 'rgba(16,185,129,0.25)' },
  done:         { label: '✅ Done',         bg: 'rgba(22,163,74,0.08)',   color: '#16a34a', border: 'rgba(22,163,74,0.25)' },
  failed:       { label: '❌ Failed',       bg: 'rgba(239,68,68,0.08)',   color: '#dc2626', border: 'rgba(239,68,68,0.25)' },
}

export default function VideosHistoryPage() {
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/videos')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) setVideos(d)
        else setError('Failed to load videos')
        setLoading(false)
      })
      .catch(() => { setError('Failed to load videos'); setLoading(false) })
  }, [])

  const groups = groupByDate(videos)

  return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main">

        {/* Header */}
        <header className="shrink-0 relative flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
          <Link href="/" className="w-9 h-9 flex items-center justify-center " style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b' }}>←</Link>
          <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center">
            <span className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Videos</span>
            {videos.length > 0 && <span className="text-[10px]" style={{ color: '#94a3b8' }}>{videos.length} video{videos.length !== 1 ? 's' : ''}</span>}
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
            ) : videos.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 12 }}>
                <span style={{ fontSize: 44 }}>🎬</span>
                <p style={{ fontSize: 15, fontWeight: 500, color: '#94a3b8' }}>No videos yet</p>
                <p style={{ fontSize: 13, color: '#cbd5e1', textAlign: 'center', maxWidth: 260 }}>Videos will appear here once you complete the full pipeline and generate a reel.</p>
                <Link href="/" style={{ fontSize: 13, fontWeight: 600, padding: '10px 20px', borderRadius: 0, background: 'rgba(99,102,241,0.08)', color: '#6366f1', border: '1px solid rgba(99,102,241,0.2)', textDecoration: 'none', marginTop: 4 }}>
                  Create your first reel →
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {Object.entries(groups).map(([dateKey, dayVideos]) => (
                  <div key={dateKey}>
                    {/* Date group header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#6366f1' }}>
                          {dateLabel(dateKey, dayVideos)}
                        </span>
                        <span style={{ fontSize: 11, color: '#cbd5e1', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 0, padding: '1px 8px' }}>
                          {dayVideos.length}
                        </span>
                      </div>
                      <div style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
                    </div>

                    {/* Video card grid — equal-size cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
                      {dayVideos.map(v => {
                        const badge = STATUS_BADGE[v.status] || STATUS_BADGE.pending
                        return (
                          <div key={v.id} style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: 0, overflow: 'hidden', boxShadow: '0 1px 6px rgba(99,102,241,0.06)', display: 'flex', flexDirection: 'column' }}>

                            {/* Thumbnail / video — fixed 9:16 aspect ratio box */}
                            <div style={{ width: '100%', aspectRatio: '9/16', position: 'relative', background: '#0f172a', flexShrink: 0, maxHeight: 340, overflow: 'hidden' }}>
                              {v.video_url ? (
                                <video
                                  src={v.video_url}
                                  controls
                                  playsInline
                                  poster={v.thumbnail_url ?? undefined}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                              ) : v.thumbnail_url ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img src={v.thumbnail_url} alt="thumbnail" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                <div style={{
                                  width: '100%', height: '100%',
                                  background: 'linear-gradient(135deg, #e0e7ff 0%, #f0f4ff 100%)',
                                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
                                }}>
                                  <span style={{ fontSize: 36 }}>🎬</span>
                                  <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500, textAlign: 'center', padding: '0 12px' }}>
                                    {v.status === 'rendering' || v.status === 'processing' ? 'Rendering...' : v.status === 'audio_ready' ? 'Audio ready\nClick to generate video' : 'Not generated yet'}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Card body — flex-1 so all cards stay same height in a row */}
                            <div style={{ padding: '12px 12px 10px 12px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                              {/* Top row: time + status */}
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ fontSize: 10, color: '#94a3b8' }}>{formatTime(v.created_at)}</span>
                                <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 0, background: badge.bg, color: badge.color, border: '1px solid ' + badge.border, whiteSpace: 'nowrap' }}>
                                  {badge.label}
                                </span>
                              </div>

                              {/* Hook — 2 lines max */}
                              <p style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', lineHeight: 1.45, margin: 0, wordBreak: 'break-word', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                {v.hook}
                              </p>

                              {/* Topic pill — 1 line */}
                              <p style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4, background: '#f8faff', padding: '5px 8px', border: '1px solid #e2e8f0', margin: 0, wordBreak: 'break-word', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                {v.question.split('\n')[0]}
                              </p>

                              {/* Action buttons — push to bottom */}
                              <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 4 }}>
                                {v.audio_url && (
                                  <a href={v.audio_url} target="_blank" rel="noreferrer"
                                    style={{ flex: 1, padding: '6px 0', textAlign: 'center', fontSize: 10, fontWeight: 600, color: '#6366f1', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', textDecoration: 'none', display: 'block' }}>
                                    🔊 Audio
                                  </a>
                                )}
                                {v.video_url && (
                                  <a href={v.video_url} target="_blank" rel="noreferrer"
                                    style={{ flex: 1, padding: '6px 0', textAlign: 'center', fontSize: 10, fontWeight: 600, color: '#ffffff', background: 'linear-gradient(135deg, #3b82f6, #6366f1)', border: 'none', textDecoration: 'none', display: 'block' }}>
                                    ▶ Watch
                                  </a>
                                )}
                                {v.video_url && (
                                  <a href={v.video_url} download="reel.mp4"
                                    style={{ flex: 1, padding: '6px 0', textAlign: 'center', fontSize: 10, fontWeight: 600, color: '#ffffff', background: 'linear-gradient(135deg, #ec4899, #8b5cf6)', border: 'none', textDecoration: 'none', display: 'block' }}>
                                    ⬇ Download
                                  </a>
                                )}
                                {!v.audio_url && !v.video_url && (
                                  <Link href="/audio"
                                    style={{ flex: 1, padding: '6px 0', textAlign: 'center', fontSize: 10, fontWeight: 600, color: '#6366f1', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', textDecoration: 'none', display: 'block' }}>
                                    Continue →
                                  </Link>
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
      </div>
    </div>
  )
}
