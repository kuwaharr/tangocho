import type { Card } from '../server/api-types.ts'

/** 作ったカードを表示する。表示だけを行い、編集はできない */
export function CardList({ cards }: { cards: Card[] }) {
  return (
    <>
      <h2>カード</h2>
      {cards.map(({ word, partOfSpeech, meaning, example, source }) => (
        <article key={word}>
          <h3>{word}</h3>
          <dl>
            <dt>品詞</dt>
            <dd>{partOfSpeech}</dd>
            <dt>意味</dt>
            <dd>{meaning}</dd>
            <dt>例文</dt>
            <dd lang="en">{example}</dd>
          </dl>
          {source ? (
            <p>
              元にした辞書の候補{source.word !== word && `（「${source.word}」の候補）`}:{' '}
              {source.meaning}
            </p>
          ) : (
            <p>注意: 辞書にない単語のため、意味は辞書で裏付けられていません。</p>
          )}
        </article>
      ))}
    </>
  )
}
