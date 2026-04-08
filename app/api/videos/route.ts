import { NextRequest, NextResponse } from 'next/server'
import { getDb, initDb } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    await initDb()
    const sql = getDb()
    const { script_id, question, hook, audio_url, video_url, thumbnail_url, status } = await req.json()
    if (!question || !hook) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const result = await sql`
      INSERT INTO videos (script_id, question, hook, audio_url, video_url, thumbnail_url, status)
      VALUES (${script_id ?? null}, ${question}, ${hook}, ${audio_url ?? null}, ${video_url ?? null}, ${thumbnail_url ?? null}, ${status ?? 'pending'})
      RETURNING id, created_at
    `
    return NextResponse.json({ id: result[0].id, created_at: result[0].created_at })
  } catch (err) {
    console.error('POST /api/videos error:', err)
    return NextResponse.json({ error: 'Failed to save video' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await initDb()
    const sql = getDb()
    const { id, video_url, thumbnail_url, status } = await req.json()
    if (!id) {
      return NextResponse.json({ error: 'Missing video id' }, { status: 400 })
    }
    await sql`
      UPDATE videos
      SET
        video_url = COALESCE(${video_url ?? null}, video_url),
        thumbnail_url = COALESCE(${thumbnail_url ?? null}, thumbnail_url),
        status = COALESCE(${status ?? null}, status)
      WHERE id = ${id}
    `
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('PATCH /api/videos error:', err)
    return NextResponse.json({ error: 'Failed to update video' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await initDb()
    const sql = getDb()
    const { id } = await req.json()
    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    }
    await sql`DELETE FROM videos WHERE id = ${id}`
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/videos error:', err)
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 })
  }
}

export async function GET() {
  try {
    await initDb()
    const sql = getDb()
    const videos = await sql`
      SELECT id, script_id, question, hook, audio_url, video_url, thumbnail_url, status, created_at
      FROM videos
      ORDER BY created_at DESC
    `
    return NextResponse.json(videos)
  } catch (err) {
    console.error('GET /api/videos error:', err)
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 })
  }
}
