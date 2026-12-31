import { useEffect, useRef, useState } from 'react'
import type { Card } from '../server/api-types.ts'
import { CardList } from './CardList.tsx'
import { createCards, wordsWithoutCards } from './create-cards.ts'
import { requestCard } from './request-card.ts'

type Props = {
  /** 登録する単語。カードはこの順に並べる */
  words: string[]
  /** 作成の進み具合。作成中でなければ null */
  progress: { done: number; total: number } | null
  onProgress: (progress: Props['progress']) => void
}

/** 「カードを作る」ボタンと、作ったカード */
export function CardSection({ words, progress, onProgress }: Props) {
  // 登録する単語から外れた語のカードも残し、選び直したときに作り直さない
  const [cards, setCards] = useState<ReadonlyMap<string, Card>>(new Map())

  // 単語を入力し直すと、この部品は画面から消える。その後は残りを依頼しない
  const isClosed = useRef(false)
  useEffect(() => {
    isClosed.current = false
    return () => {
      isClosed.current = true
    }
  }, [])

  async function create(targets: string[]) {
    let done = 0
    onProgress({ done, total: targets.length })

    await createCards(
      targets,
      requestCard,
      (word, result) => {
        if (result.ok) {
          setCards((previous) => new Map(previous).set(word, result.card))
        }
        onProgress({ done: ++done, total: targets.length })
      },
      () => isClosed.current,
    )

    onProgress(null)
  }

  const shownCards = words.flatMap((word) => cards.get(word) ?? [])
  const remaining = wordsWithoutCards(words, cards)

  return (
    <>
      <p>
        <button
          type="button"
          disabled={progress !== null || remaining.length === 0}
          onClick={() => create(remaining)}
        >
          カードを作る
        </button>
      </p>
      {progress && (
        <p role="status">
          作成中: {progress.done} / {progress.total}
        </p>
      )}
      {shownCards.length > 0 && <CardList cards={shownCards} />}
    </>
  )
}
