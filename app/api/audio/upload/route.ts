import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const heygenKey = process.env.HEYGEN_API_KEY
  if (!heygenKey) {
    return NextResponse.json({ error: 'HeyGen not configured' }, { status: 503 })
  }

  let audioBuffer: ArrayBuffer
  try {
    audioBuffer = await req.arrayBuffer()
  } catch {
    return NextResponse.json({ error: 'Failed to read audio body' }, { status: 400 })
  }

  if (!audioBuffer || audioBuffer.byteLength === 0) {
    return NextResponse.json({ error: 'Empty audio body' }, { status: 400 })
  }

  let uploadRes: Response
  try {
    uploadRes = await fetch('https://upload.heygen.com/v1/asset', {
      method: 'POST',
      headers: {
        'X-Api-Key': heygenKey,
        'Content-Type': 'audio/mpeg',
      },
      body: audioBuffer,
    })
  } catch (err) {
    console.error('HeyGen audio upload fetch error:', err)
    return NextResponse.json({ error: 'Failed to reach HeyGen upload' }, { status: 502 })
  }

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => String(uploadRes.status))
    console.error('HeyGen audio upload error:', uploadRes.status, errText)
    return NextResponse.json({ error: `HeyGen upload error (${uploadRes.status}): ${errText}` }, { status: 502 })
  }

  const data = await uploadRes.json()
  const url = data?.data?.url ?? data?.url

  if (!url) {
    console.error('HeyGen upload missing url:', data)
    return NextResponse.json({ error: 'HeyGen upload did not return a URL' }, { status: 502 })
  }

  return NextResponse.json({ url })
}
