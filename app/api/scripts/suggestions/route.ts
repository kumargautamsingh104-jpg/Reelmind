import { NextResponse } from 'next/server'
import { getDb, initDb } from '@/lib/db'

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
    // Fetch the 4 most recent distinct questions (strip any tone/format suffix before deduping)
    const rows = await sql`
      SELECT DISTINCT ON (
        TRIM(SPLIT_PART(question, E'\n', 1))
      )
        TRIM(SPLIT_PART(question, E'\n', 1)) AS topic,
        created_at
      FROM scripts
      ORDER BY TRIM(SPLIT_PART(question, E'\n', 1)), created_at DESC
      LIMIT 8
    `
    // Sort by created_at desc after dedup, take top 4
    const topics: string[] = (rows as Record<string, string>[])
      .sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      .slice(0, 4)
      .map(r => r.topic as string)
      .filter(Boolean)

    // Pad with fallbacks if DB has fewer than 4 unique topics
    const merged = [...topics]
    for (const fb of FALLBACK) {
      if (merged.length >= 4) break
      if (!merged.includes(fb)) merged.push(fb)
    }

    return NextResponse.json({ suggestions: merged.slice(0, 4) })
  } catch (err) {
    console.error('GET /api/scripts/suggestions error:', err)
    // Always return something — fallback on any error
    return NextResponse.json({ suggestions: FALLBACK })
  }
}
