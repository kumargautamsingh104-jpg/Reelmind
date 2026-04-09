import { NextRequest, NextResponse } from 'next/server'
import { getOpenAI, cleanDashes, withRetry } from '@/lib/openai'
import { P2_PROMPT } from '@/prompts/p2-answer'
import { AK_REELS_FOUNDER } from '@/data/ak-reels-founder'
import { AK_REELS_STUDENT } from '@/data/ak-reels-student'

// Script generation uses the full model — voice quality matters here
const SCRIPT_MODEL = 'gpt-4o'

export async function POST(req: NextRequest) {
  try {
    const { question, audience, hook } = await req.json()
    if (!question) return NextResponse.json({ error: 'Question is required' }, { status: 400 })
    if (!P2_PROMPT) return NextResponse.json({ error: 'P2 prompt not configured' }, { status: 503 })

    // Select transcript set based on audience — only relevant transcripts injected
    let transcripts: string[]
    if (audience === 'founder') {
      transcripts = AK_REELS_FOUNDER
    } else if (audience === 'student') {
      transcripts = AK_REELS_STUDENT
    } else {
      transcripts = [...AK_REELS_FOUNDER, ...AK_REELS_STUDENT]
    }

    const client = getOpenAI()

    // Build archetype lock — injected at TOP of system prompt AND start of user message
    let archetypeLock = ''
    let userArchetypePrefix = ''
    if (audience === 'founder') {
      archetypeLock = '⚠️ ARCHETYPE LOCKED: You MUST use ARCHETYPE A — FOUNDER WISDOM REEL for this script. Do NOT use Archetype B. Do NOT write "See," opener. Do NOT write any countdown list. Do NOT include a CTA. Use ANAPHORA for philosophy/framework topics, or PUNCHY SEQUENCE for specific decisions/opinions — choose based on the topic as instructed in the prompt.\n\n'
      userArchetypePrefix = 'ARCHETYPE A LOCKED — Founder Wisdom Reel. No countdown. No CTA. Use anaphora or punchy sequence based on topic type.\n\n'
    } else if (audience === 'student') {
      archetypeLock = '⚠️ ARCHETYPE LOCKED: You MUST use ARCHETYPE B — STUDENT GROWTH HACK REEL for this script. Do NOT use Archetype A. Include 3 countdown items (weakest first → strongest last, NEVER backwards). End with ONE short founder CTA line — NEVER "comment [KEYWORD]", NEVER "my team will DM you", NEVER "follow for more such insightful videos". NEVER write "Here are 3 things" before starting.\n\n'
      userArchetypePrefix = 'ARCHETYPE B LOCKED — Student Growth Hack Reel. Countdown (forward: weakest first → strongest last) + one founder CTA line required.\n\n'
    }

    const systemPrompt = archetypeLock + P2_PROMPT
      .replace('{{AK_REELS_DATA}}', transcripts.join('\n\n---\n\n'))

    const completion = await withRetry(() => client.chat.completions.create({
      model: SCRIPT_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `${userArchetypePrefix}Hook: ${hook ?? question}\n\nQuestion/Topic: ${question}` },
      ],
    }))

    const answer = cleanDashes(completion.choices[0].message.content?.trim() ?? '')

    return NextResponse.json({ answer })
  } catch (err: unknown) {
    console.error('POST /api/generate/answer error:', err)
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.includes('529') || msg.toLowerCase().includes('overloaded')) {
      return NextResponse.json({ error: 'OpenAI is temporarily overloaded. Please wait a moment and try again.' }, { status: 503 })
    }
    if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('insufficient_quota')) {
      return NextResponse.json({ error: 'API quota exceeded. Please check your OpenAI plan.' }, { status: 429 })
    }
    return NextResponse.json({ error: 'Failed to generate answer' }, { status: 500 })
  }
}
