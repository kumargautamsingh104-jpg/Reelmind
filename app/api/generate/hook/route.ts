import { NextRequest, NextResponse } from 'next/server'
import { getOpenAI, MODEL, cleanDashes, withRetry } from '@/lib/openai'
import { P1_PROMPT } from '@/prompts/p1-hook'
import { HOOKS_DATABASE } from '@/data/hooks-database'

export async function POST(req: NextRequest) {
  try {
    const { question } = await req.json()
    if (!question) return NextResponse.json({ error: 'Question is required' }, { status: 400 })
    if (!P1_PROMPT) return NextResponse.json({ error: 'P1 prompt not configured' }, { status: 503 })

    const client = getOpenAI()
    const systemPrompt = P1_PROMPT.replace('{{HOOKS_DATABASE}}', HOOKS_DATABASE.join('\n'))

    const completion = await withRetry(() => client.chat.completions.create({
      model: MODEL,
      temperature: 0.9,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Question: ${question}` },
      ],
    }))

    const text = completion.choices[0].message.content ?? ''

    const hook1Match = text.match(/HOOK 1:\s*(.+?)(?:\n|$)/i)
    const score1Match = text.match(/HOOK 1[\s\S]*?SCORE:\s*(\d+)/i)
    const reason1Match = text.match(/HOOK 1[\s\S]*?REASON:\s*(.+?)(?:\n|$)/i)
    const hook2Match = text.match(/HOOK 2:\s*(.+?)(?:\n|$)/i)
    const score2Match = text.match(/HOOK 2[\s\S]*?SCORE:\s*(\d+)/i)
    const reason2Match = text.match(/HOOK 2[\s\S]*?REASON:\s*(.+?)(?:\n|$)/i)

    return NextResponse.json({
      hook1: cleanDashes(hook1Match?.[1]?.trim() ?? 'Hook 1'),
      score1: parseInt(score1Match?.[1] ?? '7'),
      reason1: reason1Match?.[1]?.trim() ?? 'strong hook',
      hook2: cleanDashes(hook2Match?.[1]?.trim() ?? 'Hook 2'),
      score2: parseInt(score2Match?.[1] ?? '6'),
      reason2: reason2Match?.[1]?.trim() ?? 'good hook',
      _raw: text,
    })
  } catch (err: unknown) {
    console.error('POST /api/generate/hook error:', err)
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.includes('529') || msg.toLowerCase().includes('overloaded')) {
      return NextResponse.json({ error: 'OpenAI is temporarily overloaded. Please wait a moment and try again.' }, { status: 503 })
    }
    if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('insufficient_quota')) {
      return NextResponse.json({ error: 'API quota exceeded. Please check your OpenAI plan.' }, { status: 429 })
    }
    return NextResponse.json({ error: 'Failed to generate hooks' }, { status: 500 })
  }
}
