import { Hono } from 'hono'
import type { WordsError, WordsSuccess } from './api-types.ts'
import { parseWords } from './parse-words.ts'

export const app = new Hono()

app.post('/api/words', async (c) => {
  // JSON として読めないときは undefined にし、形式が正しくない場合とまとめて扱う
  const body: unknown = await c.req.json().catch(() => undefined)
  if (!hasText(body)) {
    return c.json<WordsError>({ error: 'invalid_request' }, 400)
  }

  const { words, invalidLines } = parseWords(body.text)
  if (invalidLines.length > 0) {
    return c.json<WordsError>({ error: 'invalid_lines', lines: invalidLines }, 400)
  }
  if (words.length === 0) {
    return c.json<WordsError>({ error: 'no_words' }, 400)
  }
  return c.json<WordsSuccess>({ words })
})

function hasText(body: unknown): body is { text: string } {
  return (
    typeof body === 'object' && body !== null && 'text' in body && typeof body.text === 'string'
  )
}
