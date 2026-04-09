import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const heygenKey = process.env.HEYGEN_API_KEY
  const avatarId = process.env.HEYGEN_AVATAR_ID
  const elevenKey = process.env.ELEVENLABS_API_KEY
  const voiceId = process.env.ELEVENLABS_VOICE_ID

  if (!heygenKey || !avatarId) {
    return NextResponse.json({ error: 'HeyGen not configured' }, { status: 503 })
  }
  if (!elevenKey || !voiceId) {
    return NextResponse.json({ error: 'ElevenLabs not configured' }, { status: 503 })
  }

  let hook: string, answer: string
  try {
    const body = await req.json()
    hook = body.hook ?? ''
    answer = body.answer ?? ''
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  if (!hook.trim() && !answer.trim()) {
    return NextResponse.json({ error: 'hook and answer are required' }, { status: 400 })
  }

  const scriptText = [hook, answer].filter(Boolean).join('\n\n')

  // ── Step 1: Generate audio from ElevenLabs server-side ──────────
  let audioBuffer: ArrayBuffer
  try {
    const audioRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': elevenKey,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg',
      },
      body: JSON.stringify({
        text: scriptText,
        model_id: 'eleven_v3',
        language_code: 'en',
        apply_text_normalization: 'on',
        voice_settings: {
          stability: 0.28,
          similarity_boost: 0.78,
          style: 0.35,
          use_speaker_boost: true,
        },
      }),
    })
    if (!audioRes.ok) {
      const errText = await audioRes.text().catch(() => String(audioRes.status))
      console.error('ElevenLabs error:', audioRes.status, errText)
      return NextResponse.json({ error: `ElevenLabs error (${audioRes.status}): ${errText}` }, { status: 502 })
    }
    audioBuffer = await audioRes.arrayBuffer()
  } catch (err) {
    console.error('ElevenLabs fetch error:', err)
    return NextResponse.json({ error: 'Failed to reach ElevenLabs' }, { status: 502 })
  }

  // ── Step 2: Upload audio to HeyGen asset store → get public URL ─
  let publicAudioUrl: string
  try {
    const uploadRes = await fetch('https://upload.heygen.com/v1/asset', {
      method: 'POST',
      headers: {
        'X-Api-Key': heygenKey,
        'Content-Type': 'audio/mpeg',
      },
      body: audioBuffer,
    })
    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => String(uploadRes.status))
      console.error('HeyGen asset upload error:', uploadRes.status, errText)
      return NextResponse.json({ error: `HeyGen upload error (${uploadRes.status}): ${errText}` }, { status: 502 })
    }
    const uploadData = await uploadRes.json()
    publicAudioUrl = uploadData?.data?.url ?? uploadData?.url
    if (!publicAudioUrl) {
      console.error('HeyGen upload missing url:', uploadData)
      return NextResponse.json({ error: 'HeyGen upload did not return a URL' }, { status: 502 })
    }
  } catch (err) {
    console.error('HeyGen asset upload fetch error:', err)
    return NextResponse.json({ error: 'Failed to upload audio to HeyGen' }, { status: 502 })
  }

  // ── Step 3: Submit video generation with public audio URL ───────
  let videoRes: Response
  try {
    videoRes = await fetch('https://api.heygen.com/v2/video/generate', {
      method: 'POST',
      headers: {
        'X-Api-Key': heygenKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        video_inputs: [
          {
            character: {
              type: 'avatar',
              avatar_id: avatarId,
            },
            voice: {
              type: 'audio',
              audio_url: publicAudioUrl,
            },
          },
        ],
        dimension: { width: 1080, height: 1920 },
        test: false,
      }),
    })
  } catch (err) {
    console.error('HeyGen generate fetch error:', err)
    return NextResponse.json({ error: 'Failed to reach HeyGen' }, { status: 502 })
  }

  if (!videoRes.ok) {
    const errText = await videoRes.text().catch(() => String(videoRes.status))
    console.error('HeyGen generate API error:', videoRes.status, errText)
    return NextResponse.json({ error: `HeyGen error (${videoRes.status}): ${errText}` }, { status: 502 })
  }

  const data = await videoRes.json()
  console.log('HeyGen generate response:', JSON.stringify(data))
  const video_id = data?.data?.video_id ?? data?.video_id

  if (!video_id) {
    console.error('HeyGen response missing video_id:', data)
    return NextResponse.json({ error: 'HeyGen did not return a video_id' }, { status: 502 })
  }

  return NextResponse.json({ video_id })
}
