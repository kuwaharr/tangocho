import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Card } from '../server/api-types.ts'
import { CardList } from './CardList.tsx'
import { createCards, wordsWithoutCards } from './create-cards.ts'
import { ExportSection } from './ExportSection.tsx'
import { type CardResult, requestCard } from './request-card.ts'

type FailureReason = Extract<CardResult, { ok: false }>['reason']

const REASONS: Record<FailureReason, string> = {
  invalid_request: 'サーバーが依頼を受け付けませんでした',
  authentication_failed: 'API キーがないか、正しくありません',
  busy: '混雑や利用量の制限で受け付けられませんでした',
  creation_failed: 'カードを作れませんでした',
  unreachable: 'サーバーに接続できませんでした',
}

type Props = {
  /** 登録する単語。カードはこの順に並べる */
  words: string[]
  /** 作成の進み具合。作成中でなければ null */
  progress: { done: number; total: number } | null
  onProgress: (progress: Props['progress']) => void
  /** 作ったカードを表示する場所 */
  cardArea: HTMLElement | null
}

/** 「カードを作る」「CSV を出力」の操作の区切りと、作ったカードの区切り */
export function CardSection({ words, progress, onProgress, cardArea }: Props) {
  // 登録する単語から外れた語のカードも残し、選び直したときに作り直さない
  const [cards, setCards] = useState<ReadonlyMap<string, Card>>(new Map())

  const [failures, setFailures] = useState<ReadonlyMap<string, FailureReason>>(new Map())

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
    // これから作る単語の、前回の失敗は消す
    setFailures((previous) => new Map([...previous].filter(([word]) => !targets.includes(word))))

    await createCards(
      targets,
      requestCard,
      (word, result) => {
        if (result.ok) {
          setCards((previous) => new Map(previous).set(word, result.card))
        } else {
          setFailures((previous) => new Map(previous).set(word, result.reason))
        }
        onProgress({ done: ++done, total: targets.length })
      },
      () => isClosed.current,
    )

    onProgress(null)
  }

  const shownCards = words.flatMap((word) => cards.get(word) ?? [])
  const remaining = wordsWithoutCards(words, cards)
  const failed = remaining.filter((word) => failures.has(word))

  return (
    <>
      <section className="step actions">
        <h2>カードの作成と出力</h2>
        <p>登録する単語: {words.length}語</p>
        <p>
          <button
            type="button"
            className="main-action"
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
        {failed.length > 0 && (
          <div className="error">
            <h3>作れなかった単語</h3>
            {failed.some((word) => failures.get(word) === 'authentication_failed') && (
              <p>
                <code>.env</code> の <code>ANTHROPIC_API_KEY</code> の設定を確かめて、
                <code>pnpm dev</code> を起動し直してください。
              </p>
            )}
            <ul>
              {failed.map((word) => (
                <li key={word}>
                  {word}: {REASONS[failures.get(word)!]}
                </li>
              ))}
            </ul>
            <p>
              <button
                type="button"
                className="secondary"
                disabled={progress !== null}
                onClick={() => create(failed)}
              >
                失敗した単語をやり直す
              </button>
            </p>
          </div>
        )}
        <ExportSection
          cards={shownCards}
          missingCount={remaining.length}
          isCreating={progress !== null}
        />
      </section>
      {/* カードの状態はこの部品で持ち、表示する場所だけを cardArea にする */}
      {cardArea && shownCards.length > 0 && createPortal(<CardList cards={shownCards} />, cardArea)}
    </>
  )
}
