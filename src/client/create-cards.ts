// カードをまとめて作る手順。画面の部品から分けて、テストできるようにする

import type { CardResult } from './request-card.ts'

/** 同時に依頼する数の上限 */
const CONCURRENCY = 5

/** まだカードがない単語だけを選ぶ。すでにある単語は作り直さず、費用を無駄にしない */
export function wordsWithoutCards(words: string[], cards: ReadonlyMap<string, unknown>): string[] {
  return words.filter((word) => !cards.has(word))
}

/**
 * 同時に5件まで依頼しながら、すべての単語のカードを作る。
 * 1件終わるたびに onResult を呼ぶ。shouldStop が true になったら、残りは依頼しない
 */
export async function createCards(
  words: string[],
  request: (word: string) => Promise<CardResult>,
  onResult: (word: string, result: CardResult) => void,
  shouldStop: () => boolean = () => false,
): Promise<void> {
  const queue = [...words]

  // 1つの worker は、順番待ちの単語がなくなるまで、1件ずつ依頼する
  async function worker() {
    while (queue.length > 0 && !shouldStop()) {
      const word = queue.shift()!
      const result = await request(word)
      if (!shouldStop()) onResult(word, result)
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, words.length) }, worker))
}
