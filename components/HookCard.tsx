'use client'

import { useState, useRef, useEffect } from 'react'

interface HookCardProps {
  text: string; score: number; reason: string; index: number
  onTextChange: (text: string) => void; onApprove: () => void
  approving?: boolean; disabled?: boolean
}

export default function HookCard({ text, score, reason, index, onTextChange, onApprove, approving, disabled }: HookCardProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(text)
  const [reasonOpen, setReasonOpen] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { setDraft(text) }, [text])
  useEffect(() => {
    if (editing && ref.current) {
      ref.current.focus()
      ref.current.style.height = 'auto'
      ref.current.style.height = ref.current.scrollHeight + 'px'
    }
  }, [editing])

  const scoreColor  = score >= 8 ? '#16a34a' : score >= 6 ? '#d97706' : '#dc2626'
  const scoreBg     = score >= 8 ? 'rgba(22,163,74,0.08)'   : score >= 6 ? 'rgba(217,119,6,0.08)'  : 'rgba(220,38,38,0.08)'
  const scoreBorder = score >= 8 ? 'rgba(22,163,74,0.25)'   : score >= 6 ? 'rgba(217,119,6,0.25)'  : 'rgba(220,38,38,0.25)'
  const accentBorder = score >= 8 ? '#16a34a' : score >= 6 ? '#d97706' : '#dc2626'

  return (
    <div className="fade-in" style={{
      background: '#ffffff',
      border: '1.5px solid #e2e8f0',
      borderLeft: `4px solid ${accentBorder}`,
      borderRadius: 0,
      overflow: 'hidden',
      boxShadow: '0 2px 12px rgba(99,102,241,0.08)',
      transition: 'box-shadow 0.2s, transform 0.2s',
    }}
      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 6px 20px rgba(99,102,241,0.13)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-1px)' }}
      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 12px rgba(99,102,241,0.08)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)' }}
    >
      {/* Card body */}
      <div style={{ padding: '18px 18px 14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Top row: badge + score */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{
            fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase',
            padding: '4px 10px', borderRadius: 0,
            background: 'rgba(99,102,241,0.08)', color: '#6366f1',
            border: '1px solid rgba(99,102,241,0.2)',
          }}>
            Hook {index + 1}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 0, background: scoreBg, border: `1.5px solid ${scoreBorder}` }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: scoreColor }}>{score}/10</span>
            <span style={{ fontSize: 10, color: scoreColor, opacity: 0.7 }}>
              {score >= 8 ? 'Strong' : score >= 6 ? 'Good' : 'Weak'}
            </span>
          </div>
        </div>

        {/* Hook text — click to edit */}
        <div
          onClick={() => !disabled && setEditing(true)}
          style={{
            cursor: disabled ? 'default' : 'text',
            padding: editing ? '10px 12px' : '8px 12px',
            borderRadius: 0,
            background: editing ? 'rgba(99,102,241,0.04)' : '#f8faff',
            border: editing ? '1.5px solid #6366f1' : '1.5px solid transparent',
            transition: 'all 0.15s',
          }}
        >
          {editing ? (
            <textarea ref={ref} value={draft}
              onChange={e => { setDraft(e.target.value); e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px' }}
              onBlur={() => { setEditing(false); if (draft.trim() && draft !== text) onTextChange(draft.trim()) }}
              rows={2}
              style={{
                width: '100%', background: 'transparent', color: '#0f172a',
                fontSize: 15, fontWeight: 600, lineHeight: 1.5,
                resize: 'none', outline: 'none', border: 'none',
                wordBreak: 'break-word', overflowWrap: 'break-word', fontFamily: 'inherit',
              }}
            />
          ) : (
            <p style={{
              color: '#0f172a', fontSize: 15, fontWeight: 600, lineHeight: 1.5,
              wordBreak: 'break-word', overflowWrap: 'break-word', whiteSpace: 'pre-wrap', margin: 0,
            }}>
              {text}
            </p>
          )}
        </div>
        {!editing && !disabled && (
          <p style={{ fontSize: 10, color: '#cbd5e1', marginTop: -6 }}>Tap text to edit</p>
        )}

        {/* Reason — collapsible */}
        <div>
          <button
            onClick={() => setReasonOpen(v => !v)}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              fontSize: 11, color: '#94a3b8', fontWeight: 500,
              background: 'none', border: 'none', cursor: 'pointer', padding: 0,
              fontFamily: 'inherit',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"
              style={{ transform: reasonOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s', flexShrink: 0 }}>
              <path d="M4 2l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {reasonOpen ? 'Hide reason' : 'Why this score?'}
          </button>
          {reasonOpen && (
            <p style={{
              color: '#64748b', fontSize: 12, fontStyle: 'italic', lineHeight: 1.6,
              margin: '8px 0 0 0', padding: '10px 12px',
              background: '#f8faff', borderRadius: 0,
              border: '1px solid #e2e8f0',
              wordBreak: 'break-word', overflowWrap: 'break-word',
            }}>
              &ldquo;{reason}&rdquo;
            </p>
          )}
        </div>
      </div>

      {/* Approve button */}
      <button
        onClick={onApprove}
        disabled={disabled || approving}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          padding: '15px 16px', fontSize: 13, fontWeight: 700,
          borderTop: '1px solid #e2e8f0',
          borderLeft: 'none', borderRight: 'none', borderBottom: 'none',
          background: approving
            ? 'rgba(16,185,129,0.12)'
            : disabled ? '#f8faff' : 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(5,150,105,0.12))',
          color: disabled ? '#cbd5e1' : '#059669',
          cursor: disabled ? 'not-allowed' : 'pointer',
          transition: 'all 0.15s',
          letterSpacing: '0.02em',
        } as React.CSSProperties}
        onMouseEnter={e => { if (!disabled && !approving) (e.currentTarget as HTMLButtonElement).style.background = 'linear-gradient(135deg, #10b981, #059669)'; (e.currentTarget as HTMLButtonElement).style.color = '#ffffff' }}
        onMouseLeave={e => {
          if (!approving) {
            (e.currentTarget as HTMLButtonElement).style.background = 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(5,150,105,0.12))'
            ;(e.currentTarget as HTMLButtonElement).style.color = '#059669'
          }
        }}
      >
        {approving ? (
          <>
            <span style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid rgba(16,185,129,0.3)', borderTopColor: '#10b981', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
            Generating script...
          </>
        ) : (
          <>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2.5 7.5L5.5 10.5L11.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Use Hook {index + 1}
          </>
        )}
      </button>
    </div>
  )
}
