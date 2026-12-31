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
