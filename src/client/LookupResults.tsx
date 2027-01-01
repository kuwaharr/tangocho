import { useState } from 'react'
import type { Entry, LookupResult } from '../server/api-types.ts'
import { CardSection } from './CardSection.tsx'
import { checkSummary } from './check-summary.ts'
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
  const { warnings, choices } = checkSummary(results, selections)

  return (
    <>
      <section className="step check">
        <h2>
          単語の確認
          {/* 0件のものは表示しない。\uFE0E は、記号を絵文字ではなく文字として表示させる */}
          {warnings > 0 && <Count type="warning" symbol={'⚠\uFE0E'} label="警告" count={warnings} />}
          {choices > 0 && <Count type="choice" symbol="○" label="選択できる単語" count={choices} />}
        </h2>
        {results.map((result) => {
          const { input, bases } = result
          const selected = selectedEntry(result, selections)
          return (
            <section key={input.word} className="word">
              {/* 単語の右側に、登録する単語の選択を並べる */}
              <div className={bases.length > 0 ? 'word-heading selectable' : 'word-heading'}>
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
              </div>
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

type CountProps = { type: 'warning' | 'choice'; symbol: string; label: string; count: number }

/** 見出しの横の件数。記号と色で表し、意味はマウスを重ねるか読み上げで伝える */
function Count({ type, symbol, label, count }: CountProps) {
  const text = `${label}: ${count}件`
  return (
    <span className={`count ${type}`} role="img" aria-label={text} title={text}>
      {symbol} {count}
    </span>
  )
}

/** 辞書の検索結果。注意と最初の候補は常に表示し、他の候補は折りたたむ */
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
      {/* 最初の1件は常に表示し、2件目からは折りたたむ */}
      <CandidateList candidates={candidates.slice(0, 1)} />
      {candidates.length > 1 && (
        <details>
          <summary>辞書からの他の候補（{candidates.length - 1}件）</summary>
          <CandidateList candidates={candidates.slice(1)} />
        </details>
      )}
    </>
  )
}

function CandidateList({ candidates }: { candidates: Entry['candidates'] }) {
  return (
    <ul className="candidates">
      {candidates.map(({ partsOfSpeech, meaning }, index) => (
        // 候補は並べ替えないため、順番を key にできる
        <li key={index}>
          {partsOfSpeech.length > 0 && (
            <span className="parts-of-speech">【{partsOfSpeech.join('・')}】</span>
          )}
          {meaning}
        </li>
      ))}
    </ul>
  )
}
