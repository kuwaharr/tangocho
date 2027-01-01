import { describe, expect, test } from 'vitest'
import { createCards, wordsWithoutCards } from './create-cards.ts'
import type { CardResult } from './request-card.ts'

const success = (word: string): CardResult => ({
  ok: true,
  card: {
    word,
    meanings: [
      {
        partOfSpeech: 'n',
        meaning: '意味',
        example: 'An example.',
        blankedExample: 'An _.',
        source: null,
      },
    ],
  },
})

const words = Array.from({ length: 12 }, (_, i) => `word${i}`)

test('カードがない単語だけを選ぶ', () => {
  const cards = new Map([['run', {}]])

  expect(wordsWithoutCards(['run', 'ran', 'constructor'], cards)).toEqual(['ran', 'constructor'])
})

describe('まとめて作る', () => {
  test('同時に5件を超えて依頼せず、すべての結果を知らせる', async () => {
    let running = 0
    let max = 0
    const done: string[] = []

    await createCards(
      words,
      async (word) => {
        max = Math.max(max, ++running)
        await new Promise((resolve) => setTimeout(resolve, 1))
        running--
        return success(word)
      },
      (word) => done.push(word),
    )

    expect(max).toBe(5)
    expect(done.toSorted()).toEqual(words.toSorted())
  })

  test('止めるよう指示されたら、残りを依頼しない', async () => {
    const requested: string[] = []
    let stopped = false

    await createCards(
      words,
      async (word) => {
        requested.push(word)
        stopped = true
        return success(word)
      },
      () => {},
      () => stopped,
    )

    expect(requested).toEqual(['word0'])
  })

  test('認証に失敗したら残りを依頼せず、依頼しなかった単語も失敗として知らせる', async () => {
    const requested: string[] = []
    const failed: string[] = []

    await createCards(
      words,
      async (word) => {
        requested.push(word)
        return { ok: false, reason: 'authentication_failed' }
      },
      (word, result) => {
        expect(result).toEqual({ ok: false, reason: 'authentication_failed' })
        failed.push(word)
      },
    )

    expect(requested).toEqual(words.slice(0, 5))
    expect(failed.toSorted()).toEqual(words.toSorted())
  })

  test('ほかの失敗では、残りも依頼する', async () => {
    const requested: string[] = []

    await createCards(
      words,
      async (word) => {
        requested.push(word)
        return { ok: false, reason: 'busy' }
      },
      () => {},
    )

    expect(requested).toEqual(words)
  })

  test('単語がなければ何もしない', async () => {
    await createCards(
      [],
      async () => expect.unreachable(),
      () => expect.unreachable(),
    )
  })
})
