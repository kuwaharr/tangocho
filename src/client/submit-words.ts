import type { InvalidLine, LookupResult, WordsError, WordsSuccess } from '../server/api-types.ts'

export type SubmitResult =
  | { status: 'accepted'; results: LookupResult[] }
  | { status: 'invalid_lines'; lines: InvalidLine[] }
  | { status: 'no_words' }
  | { status: 'too_many_words'; count: number; limit: number }
  | { status: 'failed' }

/** 入力をサーバーに送り、画面に表示する結果に変換する */
export async function submitWords(text: string): Promise<SubmitResult> {
  try {
    const response = await fetch('/api/words', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })

    if (response.ok) {
      const { results }: WordsSuccess = await response.json()
      return { status: 'accepted', results }
    }

    // サーバーに転送できないときは JSON ではない応答が返り、ここで例外になる
    const body: WordsError = await response.json()
    switch (body.error) {
      case 'invalid_lines':
        return { status: 'invalid_lines', lines: body.lines }
      case 'no_words':
        return { status: 'no_words' }
      case 'too_many_words':
        return { status: 'too_many_words', count: body.count, limit: body.limit }
      default:
        return { status: 'failed' }
    }
  } catch {
    return { status: 'failed' }
  }
}
