'use client'

import { useEffect, useRef, useState } from 'react'
import { Message } from '@/context/ReelMindContext'

interface Props {
  messages: Message[]; input: string
  onInputChange: (v: string) => void; onSend: () => void
  loading: boolean; streamingContent?: string
  onFinalize?: (content: string) => void; placeholder?: string
  finalizeLabel?: string; welcomeMessage?: string
}

function wordCount(t: string) { return t.trim().split(/\s+/).filter(Boolean).length }

const bubbleBase: React.CSSProperties = {
  wordBreak: 'break-word', overflowWrap: 'break-word', whiteSpace: 'pre-wrap', minWidth: 0,
}

export default function ChatInterface({ messages, input, onInputChange, onSend, loading, streamingContent = '', onFinalize, placeholder = 'Type a message...', finalizeLabel = '✓ Finalize', welcomeMessage }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const editTextareaRef = useRef<HTMLTextAreaElement>(null)
  const [editingIdx, setEditingIdx] = useState<number | null>(null)
  const [editDraft, setEditDraft] = useState('')

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, streamingContent])

  // Auto-expand textarea to full height when edit mode opens
  useEffect(() => {
    if (editingIdx !== null && editTextareaRef.current) {
      const el = editTextareaRef.current
      el.style.height = 'auto'
      el.style.height = el.scrollHeight + 'px'
    }
  }, [editingIdx])

  // Detect welcome-only state — single assistant message matching the welcome text
  const isWelcomeOnly = welcomeMessage
    ? messages.length === 1 && messages[0].role === 'assistant' && messages[0].content === welcomeMessage
    : false

  return (
    <div className="flex flex-col h-full" style={{ minWidth: 0, background: '#f0f4ff' }}>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3" style={{ minWidth: 0 }}>
        {/* Welcome empty state — centered hint instead of a full bubble */}
        {isWelcomeOnly ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 gap-3 text-center" style={{ paddingTop: 48 }}>
            <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.7, maxWidth: 280 }}>
              {messages[0].content}
            </div>
            <div style={{ fontSize: 10, color: '#c7d2fe', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              type below to refine
            </div>
          </div>
        ) : messages.map((msg, i) => {
          const isAI = msg.role === 'assistant'
          const canFinalize = isAI && onFinalize && wordCount(msg.content) >= 50
          const isEditing = editingIdx === i
          const currentContent = isEditing ? editDraft : msg.content

          return (
            <div key={i} className={`flex flex-col gap-2 ${isAI ? 'items-start' : 'items-end'}`} style={{ minWidth: 0, width: '100%' }}>
              {isEditing ? (
                /* Edit mode — textarea replaces bubble */
                <div style={{ maxWidth: '88%', width: '88%', minWidth: 0 }}>
                  <div style={{ fontSize: 10, fontWeight: 600, color: '#6366f1', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4 }}>
                    ✎ Editing
                  </div>
                  <textarea
                    ref={editTextareaRef}
                    autoFocus
                    value={editDraft}
                    onChange={e => {
                      setEditDraft(e.target.value)
                      e.currentTarget.style.height = 'auto'
                      e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'
                    }}
                    rows={1}
                    className="w-full text-[13.5px] leading-relaxed resize-none outline-none"
                    style={{
                      background: '#ffffff',
                      border: '1.5px solid #6366f1',
                      borderRadius: 0,
                      padding: '12px 14px',
                      color: '#1e293b',
                      minWidth: 0,
                      boxShadow: '0 0 0 3px rgba(99,102,241,0.1)',
                      transition: 'border-color 0.15s',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      overflowWrap: 'break-word',
                    }}
                  />
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    <button
                      onClick={() => { setEditingIdx(null); setEditDraft('') }}
                      style={{
                        fontSize: 11, fontWeight: 600, padding: '5px 12px',
                        borderRadius: 0, border: '1px solid #e2e8f0',
                        background: '#f1f5f9', color: '#64748b', cursor: 'pointer',
                      }}
                    >
                      Cancel
                    </button>
                    {onFinalize && (
                      <button
                        onClick={() => { onFinalize(editDraft); setEditingIdx(null); setEditDraft('') }}
                        className="transition-all active:scale-95"
                        style={{
                          fontSize: 11, fontWeight: 700, padding: '5px 18px',
                          borderRadius: 0, border: 'none',
                          background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                          color: '#ffffff', cursor: 'pointer',
                          boxShadow: '0 2px 8px rgba(99,102,241,0.3)',
                        }}
                      >
                        ↑ Apply to script
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* Normal bubble */
                <div
                  className="px-4 py-3 text-[13.5px] leading-relaxed"
                  style={{
                    ...bubbleBase,
                    maxWidth: '88%',
                    position: 'relative',
                    ...(isAI ? {
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 0,
                      color: '#1e293b',
                      boxShadow: '0 1px 4px rgba(99,102,241,0.07)',
                      cursor: canFinalize ? 'text' : 'default',
                    } : {
                      background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                      borderRadius: 0,
                      color: 'white',
                      boxShadow: '0 2px 10px rgba(99,102,241,0.25)',
                    })
                  }}
                  onClick={() => {
                    if (canFinalize && !isEditing) {
                      setEditingIdx(i)
                      setEditDraft(msg.content)
                    }
                  }}
                  title={canFinalize ? 'Click to edit' : undefined}
                >
                  {msg.content}
                  {canFinalize && (
                    <span style={{
                      position: 'absolute', top: 8, right: 8,
                      fontSize: 9, fontWeight: 600, color: '#a5b4fc',
                      letterSpacing: '0.05em', textTransform: 'uppercase',
                      opacity: 0.7, pointerEvents: 'none',
                    }}>
                      tap to edit
                    </span>
                  )}
                </div>
              )}

              {canFinalize && (
                <button
                  onClick={() => {
                    const content = isEditing ? editDraft : msg.content
                    onFinalize(content)
                    if (isEditing) { setEditingIdx(null); setEditDraft('') }
                  }}
                  className="transition-all active:scale-95"
                  style={{
                    fontSize: 12, fontWeight: 700, padding: '6px 16px',
                    borderRadius: 0, border: 'none',
                    background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                    color: '#ffffff',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(99,102,241,0.3)',
                    letterSpacing: '0.02em',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.88' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.opacity = '1' }}
                >
                  {finalizeLabel}
                </button>
              )}
            </div>
          )
        })}

        {/* Streaming bubble */}
        {loading && streamingContent && (
          <div className="flex items-start" style={{ minWidth: 0, width: '100%' }}>
            <div className="px-4 py-3 text-[13.5px] leading-relaxed"
              style={{ ...bubbleBase, maxWidth: '88%', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 0, color: '#1e293b', boxShadow: '0 1px 4px rgba(99,102,241,0.07)' }}>
              {streamingContent}
              <span className="inline-block w-0.5 h-4 ml-0.5 align-middle rounded-sm" style={{ background: '#6366f1', opacity: 0.7, animation: 'pulse 1s ease infinite' }} />
            </div>
          </div>
        )}

        {/* Typing dots */}
        {loading && !streamingContent && (
          <div className="flex items-start">
            <div className="px-4 py-3.5" style={{ background: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(99,102,241,0.07)' }}>
              <div className="flex gap-1 items-center">
                {[0, 1, 2].map(i => (
                  <span key={i} className="w-1.5 h-1.5 rounded-full"
                    style={{ background: '#6366f1', animation: `bounce 1.2s ease infinite ${i * 0.2}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="shrink-0 px-4 py-3" style={{ borderTop: '1px solid #e2e8f0', background: '#eff6ff' }}>
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => { onInputChange(e.target.value); e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = Math.min(e.currentTarget.scrollHeight, 100) + 'px' }}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!loading && input.trim()) onSend() } }}
            disabled={loading}
            placeholder={placeholder}
            rows={1}
            className="flex-1 text-[13.5px] resize-none outline-none disabled:opacity-50"
            style={{
              background: '#dbeafe', border: '1.5px solid #60a5fa', borderRadius: 0,
              padding: '10px 14px', maxHeight: 100, color: '#0f172a', minWidth: 0,
              transition: 'border-color 0.15s, box-shadow 0.15s',
            }}
            onFocus={e => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.12)' }}
            onBlur={e => { e.currentTarget.style.borderColor = '#60a5fa'; e.currentTarget.style.boxShadow = 'none' }}
          />
          <button onClick={onSend} disabled={loading || !input.trim()}
            className="w-10 h-10 flex items-center justify-center font-bold shrink-0 transition-all active:scale-95 disabled:opacity-25"
            style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)', color: 'white', boxShadow: '0 2px 8px rgba(99,102,241,0.3)' }}>
            →
          </button>
        </div>
      </div>
    </div>
  )
}
