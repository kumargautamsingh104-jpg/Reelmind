import OpenAI from 'openai'

export const MODEL = 'gpt-4o-mini'

export function getOpenAI() {
  const key = process.env.OPENAI_API_KEY
  if (!key) throw new Error('OPENAI_API_KEY environment variable is not set')
  return new OpenAI({ apiKey: key })
}

/** Strip em dashes (—) and en dashes (–) from any AI-generated text */
export function cleanDashes(s: string): string {
  return s.replace(/\s*[—–]\s*/g, ' ').trim()
}

/**
 * Retry wrapper for OpenAI calls that may return 429 (rate limit) or 529 (overloaded).
 * Retries up to `retries` times with exponential backoff: 1s → 2s → 4s.
 * Throws on non-retryable errors immediately.
 */
export async function withRetry<T>(fn: () => Promise<T>, retries = 3): Promise<T> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      const isRetryable =
        msg.includes('529') ||
        msg.toLowerCase().includes('overloaded') ||
        msg.includes('429') ||
        msg.toLowerCase().includes('rate limit')

      if (isRetryable && attempt < retries - 1) {
        const waitMs = Math.pow(2, attempt) * 1000 // 1s → 2s → 4s
        await new Promise(r => setTimeout(r, waitMs))
        continue
      }
      throw err
    }
  }
  throw new Error('Max retries exceeded')
}
