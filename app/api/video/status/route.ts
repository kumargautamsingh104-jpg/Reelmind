import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const apiKey = process.env.HEYGEN_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'HeyGen not configured' }, { status: 503 })
  }

  const { searchParams } = new URL(req.url)
  const video_id = searchParams.get('video_id')

  if (!video_id) {
    return NextResponse.json({ error: 'Missing video_id' }, { status: 400 })
  }

  let res: Response
  try {
    res = await fetch(`https://api.heygen.com/v1/video_status.get?video_id=${video_id}`, {
      method: 'GET',
      headers: {
        'X-Api-Key': apiKey,
      },
    })
  } catch (err) {
    console.error('HeyGen status fetch error:', err)
    return NextResponse.json({ error: 'Failed to reach HeyGen' }, { status: 502 })
  }

  if (!res.ok) {
    let errText = ''
    try { errText = await res.text() } catch { errText = String(res.status) }
    console.error('HeyGen status API error:', res.status, errText)
    return NextResponse.json({ error: `HeyGen error (${res.status}): ${errText}` }, { status: 502 })
  }

  const data = await res.json()
  const status = data?.data?.status ?? 'processing'
  const video_url = data?.data?.video_url ?? null
  const thumbnail_url = data?.data?.thumbnail_url ?? null
  // Pass back HeyGen error detail so the UI can show why it failed
  const heygenError = data?.data?.error ?? null
  console.log('HeyGen status response:', JSON.stringify(data?.data ?? data))

  return NextResponse.json({ status, video_url, thumbnail_url, heygenError })
}
