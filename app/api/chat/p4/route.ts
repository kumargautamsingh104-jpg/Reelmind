import { NextRequest, NextResponse } from 'next/server'
import { getOpenAI, withRetry } from '@/lib/openai'
import { P4_PROMPT } from '@/prompts/p4-final'

// Script refinement uses the full model — voice quality matters here
const SCRIPT_MODEL = 'gpt-4o'

export async function POST(req: NextRequest) {
  try {
    const { hook, answer, messages } = await req.json()
    if (!P4_PROMPT) return new Response('P4 prompt not configured', { status: 503 })

    const client = getOpenAI()
    const systemPrompt = P4_PROMPT
      .replace('{{HOOK}}', hook ?? '')
      .replace('{{ANSWER}}', answer ?? '')

    // Build full messages array: system + history + latest user message
    const history = messages.slice(0, -1).map((m: { role: string; content: string }) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    }))
    const lastMessage = messages[messages.length - 1]

    // withRetry handles 529 overloaded + 429 rate limit with exponential backoff
    const stream = await withRetry(() => client.chat.completions.create({
      model: SCRIPT_MODEL,
      stream: true,
      messages: [
        { role: 'system', content: systemPrompt },
        ...history,
        { role: 'user', content: lastMessage?.content ?? '' },
      ],
    }))

    const encoder = new TextEncoder()
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content ?? ''
            if (text) controller.enqueue(encoder.encode(text))
          }
          controller.close()
        } catch (streamErr) {
          console.error('POST /api/chat/p4 stream error:', streamErr)
          controller.close()
        }
      },
    })

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'Cache-Control': 'no-cache',
      },
    })
  } catch (err: unknown) {
    console.error('POST /api/chat/p4 error:', err)
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.includes('529') || msg.toLowerCase().includes('overloaded')) {
      return NextResponse.json({ error: 'OpenAI is temporarily overloaded. Please wait a moment and try again.' }, { status: 503 })
    }
    if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('insufficient_quota')) {
      return NextResponse.json({ error: 'API quota exceeded. Please check your OpenAI plan.' }, { status: 429 })
    }
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 })
  }
}
