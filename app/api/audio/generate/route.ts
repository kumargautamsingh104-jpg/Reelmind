import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const apiKey = process.env.ELEVENLABS_API_KEY
  const voiceId = process.env.ELEVENLABS_VOICE_ID
  if (!apiKey || !voiceId) {
    return NextResponse.json({ error: 'ElevenLabs not configured' }, { status: 503 })
  }

  let text: string
  try {
    const body = await req.json()
    text = body.text
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  if (!text?.trim()) {
    return NextResponse.json({ error: 'No text provided' }, { status: 400 })
  }

  let res: Response
  try {
    res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_v3',
        // stability: 0.25 → lower = more expressive, better audio tag response ([sighs],
        //   [exhales], [thoughtful], [curious]) — v3 docs say creative range is 0.2-0.4
        // similarity_boost: 0.75 → slightly looser so v3 can breathe and vary naturally
        // style: 0.35 → low so audio tags + ALL CAPS emphasis do the work, not forced style
        // use_speaker_boost: true → enhances speaker characteristics for clarity
        // output_format: mp3_44100_128 → 44.1kHz / 128kbps (high quality, default is 22kHz)
        voice_settings: {
          stability: 0.25,
          similarity_boost: 0.75,
          style: 0.35,
          use_speaker_boost: true,
        },
      }),
    })
  } catch (err) {
    console.error('ElevenLabs fetch error:', err)
    return NextResponse.json({ error: 'Failed to reach ElevenLabs' }, { status: 502 })
  }

  if (!res.ok) {
    let errText = ''
    try { errText = await res.text() } catch { errText = String(res.status) }
    console.error('ElevenLabs API error:', res.status, errText)
    return NextResponse.json({ error: `ElevenLabs error (${res.status}): ${errText}` }, { status: 502 })
  }

  const audioBuffer = await res.arrayBuffer()
  return new NextResponse(audioBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(audioBuffer.byteLength),
      'Cache-Control': 'no-store',
    },
  })
}
