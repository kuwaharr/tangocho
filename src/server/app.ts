import { Hono } from 'hono'
import type { CardsError, CardsSuccess, WordsError, WordsSuccess } from './api-types.ts'
import { askClaude } from './cards/ask-claude.ts'
import { type AskClaude, createCard } from './cards/create-card.ts'
import { toCardsError } from './cards/errors.ts'
import { loadDictionary } from './dictionary/load.ts'
import { parseWords } from './parse-words.ts'

// 1回に入力できる単語数の上限。重複をまとめた後の数で数える
const WORD_LIMIT = 50

// サーバーの起動時に1回だけ読み込む
const dictionary = loadDictionary()

/** Claude を呼び出す部分（ask）は、テストで差し替える */
export function createApp(ask: AskClaude = askClaude) {
  const app = new Hono()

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
    if (words.length > WORD_LIMIT) {
      return c.json<WordsError>(
        { error: 'too_many_words', count: words.length, limit: WORD_LIMIT },
        400,
      )
    }
    return c.json<WordsSuccess>({ results: words.map((word) => dictionary.lookup(word)) })
  })

  app.post('/api/cards', async (c) => {
    // JSON と明示したリクエストだけを受け付ける。ほかのサイトのページからは、
    // ブラウザがこの指定を付けた送信を止めるため、勝手に費用を発生させられない
    const isJson = c.req.header('Content-Type')?.startsWith('application/json')
    const body: unknown = isJson ? await c.req.json().catch(() => undefined) : undefined
    const word = hasWord(body) ? toSingleWord(body.word) : null
    if (word === null) {
      return c.json<CardsError>({ error: 'invalid_request' }, 400)
    }

    try {
      // 画面から候補は受け取らず、辞書を引き直す
      const card = await createCard(dictionary.lookup(word).input, ask)
      return c.json<CardsSuccess>({ card })
    } catch (error) {
      const { code, status, log } = toCardsError(error)
      console.error(`カードを作れませんでした（${word}）: ${log}`)
      return c.json<CardsError>({ error: code }, status)
    }
  })

  return app
}

export const app = createApp()

/** INP-4 の規則に合う単語が1つだけなら、その単語を返す */
function toSingleWord(text: string): string | null {
  const { words, invalidLines } = parseWords(text)
  return words.length === 1 && invalidLines.length === 0 ? words[0]! : null
}

function hasWord(body: unknown): body is { word: string } {
  return (
    typeof body === 'object' && body !== null && 'word' in body && typeof body.word === 'string'
  )
}

function hasText(body: unknown): body is { text: string } {
  return (
    typeof body === 'object' && body !== null && 'text' in body && typeof body.text === 'string'
  )
}
