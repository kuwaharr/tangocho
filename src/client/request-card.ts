import type { Card, CardsError, CardsSuccess } from '../server/api-types.ts'

export type CardResult =
  | { ok: true; card: Card }
  | { ok: false; reason: CardsError['error'] | 'unreachable' }

/** 1単語分のカードをサーバーに依頼する。例外は投げない */
export async function requestCard(word: string): Promise<CardResult> {
  try {
    const response = await fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word }),
    })

    if (response.ok) {
      const { card }: CardsSuccess = await response.json()
      return { ok: true, card }
    }

    // サーバーに転送できないときは JSON ではない応答が返り、ここで例外になる
    const { error }: CardsError = await response.json()
    return { ok: false, reason: error }
  } catch {
    return { ok: false, reason: 'unreachable' }
  }
}
