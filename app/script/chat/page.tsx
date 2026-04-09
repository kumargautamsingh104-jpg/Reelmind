'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useReelMind, Message } from '@/context/ReelMindContext'
import ChatInterface from '@/components/ChatInterface'
import DesktopSidebar from '@/components/DesktopSidebar'

const WELCOME_MSG: Message = {
  role: 'assistant',
  content: 'How can I make this script better? Ask me to sharpen the hook, cut fluff, or punch up the ending.',
}

export default function ChatPage() {
  const router = useRouter()
  const { selectedHook, answer, p3Messages, addP3Message, setP3Final, setFinalScript, clearP4Messages } = useReelMind()
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const displayMessages: Message[] = !mounted
    ? []
    : p3Messages.length === 0 ? [WELCOME_MSG] : p3Messages

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const userMsg: Message = { role: 'user', content: input.trim() }
    addP3Message(userMsg)
    setInput(''); setLoading(true); setStreamingContent('')
    try {
      const res = await fetch('/api/chat/p3', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hook: selectedHook, answer, messages: [...p3Messages, userMsg] }),
      })
      if (!res.ok || !res.body) throw new Error()
      const reader = res.body.getReader(); const decoder = new TextDecoder(); let full = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        full += decoder.decode(value, { stream: true }); setStreamingContent(full)
      }
      setStreamingContent(''); addP3Message({ role: 'assistant', content: full })
    } catch {
      setStreamingContent(''); addP3Message({ role: 'assistant', content: 'Something went wrong. Try again.' })
    } finally { setLoading(false) }
  }

  const handleFinalize = (content: string) => {
    const hookMatch = content.match(/HOOK:\s*(.+?)(?:\n|$)/i)
    const answerMatch = content.match(/ANSWER:\s*([\s\S]+)/i)
    const h = hookMatch?.[1]?.trim() || selectedHook || ''
    const a = answerMatch?.[1]?.trim() || answer
    setP3Final(h, a); setFinalScript(h, a); clearP4Messages()
    router.push('/script/final')
  }

  return (
    <div className="desktop-shell">
      <DesktopSidebar />
      <div className="desktop-main">
        <header className="relative flex items-center justify-between px-5 py-4 shrink-0" style={{ borderBottom: '1px solid #e2e8f0', background: '#ffffff' }}>
          <Link href="/script/tentative" className="w-9 h-9 flex items-center justify-center transition-colors" style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b' }}>←</Link>
          <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center">
            <span className="font-semibold text-[15px]" style={{ color: '#0f172a' }}>Refine Script</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#6366f1' }}>P3 · Alignment</span>
          </div>
          <div className="w-9" />
        </header>
        <div className="flex-1 overflow-hidden">
          <ChatInterface messages={displayMessages} input={input} onInputChange={setInput} onSend={handleSend}
            loading={loading} streamingContent={streamingContent} onFinalize={handleFinalize}
            placeholder="Make it sharper... Cut the second point..." finalizeLabel="↑ Apply to script"
            welcomeMessage={WELCOME_MSG.content} />
        </div>
      </div>
    </div>
  )
}
