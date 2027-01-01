import { useState } from 'react'
import type { Entry, LookupResult } from '../server/api-types.ts'
import { CardSection } from './CardSection.tsx'
import { selectedEntry, type Selections, wordsToRegister } from './words-to-register.ts'

type Props = {
  results: LookupResult[]
  /** 作ったカードを表示する場所 */
  cardArea: HTMLElement | null
}

export function LookupResults({ results, cardArea }: Props) {
  // 選択は画面の側だけで持ち、サーバーには送らない
  const [selections, setSelections] = useState<Selections>(new Map())
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const words = wordsToRegister(results, selections)

  return (
    <>
      <section className="step check">
        <h2>単語の確認</h2>
        {results.map((result) => {
          const { input, bases } = result
          const selected = selectedEntry(result, selections)
          return (
            <section key={input.word} className="word">
              <h3>{input.word}</h3>
              {bases.length > 0 && (
                <p>
                  {[...bases, input].map(({ word }) => (
                    <label key={word}>
                      <input
                        type="radio"
                        // 同じ name のラジオボタンは、1つだけ選べる
                        name={`register-${input.word}`}
                        checked={selected.word === word}
                        // 作成中は、登録する単語を変えられないようにする
                        disabled={progress !== null}
                        onChange={() =>
                          setSelections((previous) => new Map(previous).set(input.word, word))
                        }
                      />
                      {word}{' '}
                    </label>
                  ))}
                </p>
              )}
              <Candidates entry={selected} />
            </section>
          )
        })}
      </section>

      <CardSection
        words={words}
        progress={progress}
        onProgress={setProgress}
        cardArea={cardArea}
      />
    </>
  )
}

/** 辞書の検索結果。注意は常に表示し、候補は折りたたむ */
function Candidates({ entry }: { entry: Entry }) {
  const { word, matchedWord, sourceWord, candidates } = entry
  if (candidates.length === 0) {
    return <p className="notice">辞書にない単語です。</p>
  }
  return (
    <>
      {matchedWord !== word && (
        <p className="notice">
          注意: 辞書の表記は「{matchedWord}」です。大文字と小文字の違いを確認してください。
        </p>
      )}
      {sourceWord !== matchedWord && <p className="note">「{sourceWord}」の意味を使っています。</p>}
      <details>
        <summary>辞書からの候補（{candidates.length}件）</summary>
        <ul>
          {candidates.map(({ partsOfSpeech, meaning }, index) => (
            // 候補は並べ替えないため、順番を key にできる
            <li key={index}>
              {partsOfSpeech.length > 0 && `【${partsOfSpeech.join('・')}】`}
              {meaning}
            </li>
          ))}
        </ul>
      </details>
    </>
  )
}
