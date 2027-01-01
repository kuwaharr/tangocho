import type { Card } from '../server/api-types.ts'
import { labeledMeaning } from './meaning-label.ts'

/** 作ったカードを表示する。表示だけを行い、編集はできない */
export function CardList({ cards }: { cards: Card[] }) {
  return (
    <section className="step cards">
      <h2>カード</h2>
      {cards.map(({ word, meanings }) => (
        <article key={word} className="card">
          <h3>{word}</h3>
          <ul>
            {meanings.map((item, index) => (
              // 意味は並べ替えないため、順番を key にできる
              <li key={index}>
                <p className="meaning">{labeledMeaning(item)}</p>
                <p className="example" lang="en">
                  {item.example}
                </p>
                <p className="example blanked" lang="en">
                  {item.blankedExample}
                </p>
                {item.source && (
                  <p className="note">
                    元にした辞書からの候補
                    {item.source.word !== word && `（「${item.source.word}」の候補）`}:{' '}
                    {item.source.meaning}
                  </p>
                )}
              </li>
            ))}
          </ul>
          {/* 辞書にない単語は、どの意味にも元の候補がない。注意はカードに1回だけ出す */}
          {meanings.every(({ source }) => !source) && (
            <p className="notice">注意: 辞書にない単語のため、意味は辞書で裏付けられていません。</p>
          )}
        </article>
      ))}
    </section>
  )
}
