import { NextResponse } from 'next/server'
import { getDb, initDb } from '@/lib/db'
import { getOpenAI, MODEL, withRetry } from '@/lib/openai'

const FALLBACK = [
  'Why most founders hire too fast and regret it',
  'What I learned about firing someone the right way',
  'Why your first hire will make or break your startup',
  'How to get your first 100 users without spending on ads',
]

export async function GET() {
  try {
    await initDb()
    const sql = getDb()

    // Fetch ALL distinct topics ever created — to understand Arnav's content areas
    const rows = await sql`
      SELECT DISTINCT
        TRIM(SPLIT_PART(question, E'\n', 1)) AS topic
      FROM scripts
      ORDER BY topic
    `

    const allTopics: string[] = (rows as Record<string, string>[])
      .map(r => r.topic as string)
      .filter(Boolean)

    // If DB is empty, return fallbacks
    if (allTopics.length === 0) {
      return NextResponse.json({ suggestions: FALLBACK })
    }

    // Use OpenAI to analyze themes and suggest 4 new ideas in the same areas
    const openai = getOpenAI()
    const topicList = allTopics.map((t, i) => `${i + 1}. ${t}`).join('\n')

    const completion = await withRetry(() =>
      openai.chat.completions.create({
        model: MODEL,
        temperature: 0.85,
        max_tokens: 200,
        messages: [
          {
            role: 'system',
            content: `You are a content strategist for Arnav Kumar — founder of Leap Finance, IIT KGP, from Ranchi. He makes Instagram Reels for Indian founders and ambitious young Indians. His content areas: hiring, firing, building startups, team culture, investor lessons, personal founder experience, career advice for students.

Given a list of topics he has already covered, suggest 4 NEW reel topic questions he has NOT covered yet — in the same thematic areas. Each suggestion must be a specific, opinionated question or statement (not generic). Plain spoken, Arnav's voice. Under 12 words each. Return ONLY a JSON array of 4 strings, nothing else.`,
          },
          {
            role: 'user',
            content: `Topics already covered:\n${topicList}\n\nSuggest 4 new topics in the same areas that he hasn't done yet.`,
          },
        ],
      })
    )

    const raw = completion.choices[0]?.message?.content?.trim() ?? ''

    // Parse JSON array from response
    const match = raw.match(/\[[\s\S]*\]/)
    if (match) {
      const parsed = JSON.parse(match[0]) as string[]
      const suggestions = parsed.filter(Boolean).slice(0, 4)
      if (suggestions.length === 4) {
        return NextResponse.json({ suggestions })
      }
    }

    // Fallback if AI response malformed
    return NextResponse.json({ suggestions: FALLBACK })
  } catch (err) {
    console.error('GET /api/scripts/suggestions error:', err)
    return NextResponse.json({ suggestions: FALLBACK })
  }
}
