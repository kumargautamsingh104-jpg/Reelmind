#!/bin/bash
echo ""
echo "ReelMind — Environment Setup"
echo "============================="
echo "(Press Enter to skip any key you don't have yet)"
echo ""

read -p "OpenAI API key (sk-proj-...):        " OPENAI_KEY
read -p "Neon DATABASE_URL:                   " DATABASE_URL
read -p "ElevenLabs API key:                  " ELEVENLABS_KEY
read -p "ElevenLabs Voice ID:                 " ELEVENLABS_VOICE
read -p "HeyGen API key:                      " HEYGEN_KEY
read -p "HeyGen Avatar ID:                    " HEYGEN_AVATAR

cat > .env.local << ENVEOF
OPENAI_API_KEY=${OPENAI_KEY}
DATABASE_URL=${DATABASE_URL}
ELEVENLABS_API_KEY=${ELEVENLABS_KEY}
ELEVENLABS_VOICE_ID=${ELEVENLABS_VOICE}
HEYGEN_API_KEY=${HEYGEN_KEY}
HEYGEN_AVATAR_ID=${HEYGEN_AVATAR}
ENVEOF

echo ""
echo "✓ .env.local saved!"
echo ""
echo "Keys set:"
[ -n "$OPENAI_KEY" ]       && echo "  ✓ OpenAI" || echo "  ✗ OpenAI (empty)"
echo "  ✓ Neon Database (pre-filled)"
[ -n "$ELEVENLABS_KEY" ]   && echo "  ✓ ElevenLabs" || echo "  ✗ ElevenLabs (empty)"
[ -n "$ELEVENLABS_VOICE" ] && echo "  ✓ ElevenLabs Voice ID" || echo "  ✗ ElevenLabs Voice ID (empty)"
[ -n "$HEYGEN_KEY" ]       && echo "  ✓ HeyGen" || echo "  ✗ HeyGen (empty)"
[ -n "$HEYGEN_AVATAR" ]    && echo "  ✓ HeyGen Avatar ID" || echo "  ✗ HeyGen Avatar ID (empty)"
echo ""
echo "Restart server: cd /Users/gautamkumar/reelmind && npm run dev"
echo ""
