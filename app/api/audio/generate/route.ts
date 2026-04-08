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
        // stability: 0.3 → "Creative" range per ElevenLabs v3 docs — more expressive,
        //   better response to [sighs] [exhales] [laughs] audio tags in the script
        // similarity_boost: 0.80 → small variance allowed for natural delivery
        // style: 0.45 → reduced so audio tags do the emotional work, not forced style
        // output_format: mp3_44100_128 → 44.1kHz / 128kbps (high quality, default is 22kHz)
        voice_settings: {
          stability: 0.3,
          similarity_boost: 0.80,
          style: 0.45,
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
