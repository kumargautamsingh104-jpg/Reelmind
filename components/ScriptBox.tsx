'use client'

import { useState, useRef, useEffect } from 'react'

interface ScriptBoxProps {
  label: string; value: string; locked?: boolean
  onChange?: (val: string) => void; minHeight?: string
}

function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length
}

export default function ScriptBox({ label, value, locked, onChange, minHeight = '80px' }: ScriptBoxProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { setDraft(value) }, [value])

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus()
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
    }
  }, [editing])

  const wc = wordCount(value)

  const containerStyle: React.CSSProperties = {
    minWidth: 0, borderRadius: 0, padding: '14px 16px',
    transition: 'border-color 0.15s, box-shadow 0.15s',
    ...(locked ? {
      background: '#f8faff',
      border: '1.5px solid #e2e8f0',
      borderLeft: '4px solid #6366f1',
      cursor: 'default',
    } : editing ? {
      background: '#ffffff',
      border: '1.5px solid #6366f1',
      boxShadow: '0 0 0 3px rgba(99,102,241,0.1)',
      cursor: 'text',
    } : {
      background: '#ffffff',
      border: '1.5px solid #e2e8f0',
      boxShadow: '0 1px 6px rgba(99,102,241,0.06)',
      cursor: 'text',
    }),
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, minWidth: 0, width: '100%' }}>
      {/* Label row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            fontSize: 11, fontWeight: 700, letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: locked ? '#94a3b8' : '#6366f1',
          }}>
            {label}
          </span>
          {locked && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none" style={{ color: '#94a3b8' }}>
                <rect x="2" y="5.5" width="8" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M4 5.5V4a2 2 0 0 1 4 0v1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
              <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>locked</span>
            </span>
          )}
          {!locked && editing && (
            <span style={{ fontSize: 10, color: '#6366f1', fontWeight: 600, background: 'rgba(99,102,241,0.08)', padding: '1px 6px', borderRadius: 999 }}>
              editing
            </span>
          )}
        </div>
        {wc > 0 && (
          <span style={{ fontSize: 10, color: '#cbd5e1', fontWeight: 500 }}>
            {wc} {wc === 1 ? 'word' : 'words'}
          </span>
        )}
      </div>

      {/* Box */}
      <div onClick={() => !locked && !editing && setEditing(true)} style={containerStyle}>
        {locked ? (
          <p style={{
            fontSize: 14, lineHeight: 1.75, margin: 0,
            color: '#334155', wordBreak: 'break-word',
            overflowWrap: 'break-word', whiteSpace: 'pre-wrap',
          }}>
            {value}
          </p>
        ) : editing ? (
          <textarea ref={textareaRef} value={draft}
            onChange={e => {
              setDraft(e.target.value)
              e.currentTarget.style.height = 'auto'
              e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'
            }}
            onBlur={() => {
              setEditing(false)
              if (onChange && draft.trim()) onChange(draft.trim())
            }}
            style={{
              width: '100%', background: 'transparent', color: '#0f172a',
              fontSize: 14, lineHeight: 1.75, resize: 'none', outline: 'none',
              border: 'none', minHeight, wordBreak: 'break-word',
              overflowWrap: 'break-word', fontFamily: 'inherit',
            }}
          />
        ) : (
          <p style={{
            fontSize: 14, lineHeight: 1.75, margin: 0,
            color: value ? '#0f172a' : '#cbd5e1',
            minHeight, wordBreak: 'break-word',
            overflowWrap: 'break-word', whiteSpace: 'pre-wrap',
          }}>
            {value || 'Click to edit...'}
          </p>
        )}
      </div>
    </div>
  )
}
