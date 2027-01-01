import { useState } from 'react'
import type { Entry, LookupResult } from '../server/api-types.ts'
import { CardSection } from './CardSection.tsx'
import { selectedEntry, type Selections, wordsToRegister } from './words-to-register.ts'

export function LookupResults({ results }: { results: LookupResult[] }) {
  // 選択は画面の側だけで持ち、サーバーには送らない
  const [selections, setSelections] = useState<Selections>(new Map())
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const words = wordsToRegister(results, selections)

  return (
    <>
      <h2>登録する単語</h2>
      <ul>
        {words.map((word) => (
          <li key={word}>{word}</li>
        ))}
      </ul>
      <CardSection words={words} progress={progress} onProgress={setProgress} />

      <h2>辞書の候補</h2>
      {results.map((result) => {
        const { input, bases } = result
        const selected = selectedEntry(result, selections)
        return (
          <section key={input.word}>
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
    </>
  )
}

function Candidates({ entry }: { entry: Entry }) {
  const { word, matchedWord, sourceWord, candidates } = entry
  if (candidates.length === 0) {
    return <p>辞書にない単語です。</p>
  }
  return (
    <>
      {matchedWord !== word && (
        <p>
          注意: 辞書の表記は「{matchedWord}」です。大文字と小文字の違いを確認してください。
        </p>
      )}
      {sourceWord !== matchedWord && <p>「{sourceWord}」の意味を使っています。</p>}
      <ul>
        {candidates.map(({ partsOfSpeech, meaning }, index) => (
          // 候補は並べ替えないため、順番を key にできる
          <li key={index}>
            {partsOfSpeech.length > 0 && `【${partsOfSpeech.join('・')}】`}
            {meaning}
          </li>
        ))}
      </ul>
    </>
  )
}
