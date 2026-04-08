import { NextRequest, NextResponse } from 'next/server'
import { getDb, initDb } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    await initDb()
    const sql = getDb()
    const { question, hook, answer, full_script } = await req.json()
    if (!question || !hook || !answer || !full_script) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const result = await sql`
      INSERT INTO scripts (question, hook, answer, full_script)
      VALUES (${question}, ${hook}, ${answer}, ${full_script})
      RETURNING id, created_at
    `
    return NextResponse.json({ id: result[0].id, created_at: result[0].created_at })
  } catch (err) {
    console.error('POST /api/scripts error:', err)
    return NextResponse.json({ error: 'Failed to save script' }, { status: 500 })
  }
}

export async function GET() {
  try {
    await initDb()
    const sql = getDb()
    const scripts = await sql`
      SELECT id, question, hook, answer, full_script, created_at
      FROM scripts
      ORDER BY created_at DESC
    `
    return NextResponse.json(scripts)
  } catch (err) {
    console.error('GET /api/scripts error:', err)
    return NextResponse.json({ error: 'Failed to fetch scripts' }, { status: 500 })
  }
}
