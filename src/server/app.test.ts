import { expect, test } from 'vitest'
import { app } from './app.ts'

// サーバーを起動せずに、リクエストを直接渡す
function postWords(body: string) {
  return app.request('/api/words', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  })
}

test('単語ごとに、辞書の検索結果を返す', async () => {
  const response = await postWords(JSON.stringify({ text: 'ran\n\nzzzz\nran' }))

  expect(response.status).toBe(200)
  const run = expect.objectContaining({ partsOfSpeech: ['動詞'] })
  expect(await response.json()).toEqual({
    results: [
      {
        input: {
          word: 'ran',
          matchedWord: 'ran',
          sourceWord: 'run',
          candidates: expect.arrayContaining([run]),
        },
        bases: [
          {
            word: 'run',
            matchedWord: 'run',
            sourceWord: 'run',
            candidates: expect.arrayContaining([run]),
          },
        ],
        defaultWord: 'run',
      },
      {
        input: { word: 'zzzz', matchedWord: null, sourceWord: null, candidates: [] },
        bases: [],
        defaultWord: 'zzzz',
      },
    ],
  })
})

test('問題のある行が1つでもあれば、単語を返さず invalid_lines を返す', async () => {
  const response = await postWords(JSON.stringify({ text: 'apple\nlook up' }))

  expect(response.status).toBe(400)
  expect(await response.json()).toEqual({
    error: 'invalid_lines',
    lines: [{ line: 2, text: 'look up' }],
  })
})

test('単語がなければ no_words を返す', async () => {
  const response = await postWords(JSON.stringify({ text: ' \n' }))

  expect(response.status).toBe(400)
  expect(await response.json()).toEqual({ error: 'no_words' })
})

/** すべて異なる単語を、1行に1つ並べる */
function differentWords(count: number): string[] {
  const letters = 'abcdefghijklmnopqrstuvwxyz'
  return Array.from({ length: count }, (_, i) => `q${letters[Math.floor(i / 26)]}${letters[i % 26]}`)
}

test('50語は受け付ける', async () => {
  const response = await postWords(JSON.stringify({ text: differentWords(50).join('\n') }))

  expect(response.status).toBe(200)
})

test('重複をまとめて50語になれば受け付ける', async () => {
  const words = differentWords(50)
  const response = await postWords(JSON.stringify({ text: [...words, ...words].join('\n') }))

  expect(response.status).toBe(200)
})

test('51語は受け付けず too_many_words を返す', async () => {
  const response = await postWords(JSON.stringify({ text: differentWords(51).join('\n') }))

  expect(response.status).toBe(400)
  expect(await response.json()).toEqual({ error: 'too_many_words', count: 51, limit: 50 })
})

test('問題のある行があれば、上限を超えていても invalid_lines を返す', async () => {
  const text = [...differentWords(51), 'look up'].join('\n')
  const response = await postWords(JSON.stringify({ text }))

  expect(await response.json()).toMatchObject({ error: 'invalid_lines' })
})

test.each([
  ['本文が空', ''],
  ['JSON ではない', 'apple'],
  ['null', 'null'],
  ['text がない', '{}'],
  ['text が文字列ではない', '{"text":["apple"]}'],
])('リクエストの形式が正しくなければ invalid_request を返す: %s', async (_name, body) => {
  const response = await postWords(body)

  expect(response.status).toBe(400)
  expect(await response.json()).toEqual({ error: 'invalid_request' })
})
