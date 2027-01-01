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
 * 1件終わるたびに onResult を呼ぶ。shouldStop が true になったら、残りは依頼しない。
 * 認証に失敗した場合も残りを依頼せず、残りの単語を認証の失敗として知らせる
 */
export async function createCards(
  words: string[],
  request: (word: string) => Promise<CardResult>,
  onResult: (word: string, result: CardResult) => void,
  shouldStop: () => boolean = () => false,
): Promise<void> {
  const queue = [...words]
  // キーの問題は、ほかの単語でも同じように失敗する
  let authenticationFailed = false

  // 1つの worker は、順番待ちの単語がなくなるまで、1件ずつ依頼する
  async function worker() {
    while (queue.length > 0 && !authenticationFailed && !shouldStop()) {
      const word = queue.shift()!
      const result = await request(word)
      if (!result.ok && result.reason === 'authentication_failed') authenticationFailed = true
      if (!shouldStop()) onResult(word, result)
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, words.length) }, worker))

  if (authenticationFailed && !shouldStop()) {
    for (const word of queue) onResult(word, { ok: false, reason: 'authentication_failed' })
  }
}
