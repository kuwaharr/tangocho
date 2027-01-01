import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import type { Card } from '../server/api-types.ts'
import { CardList } from './CardList.tsx'

const card: Card = {
  word: 'run',
  meanings: [
    {
      partOfSpeech: 'v',
      meaning: '走る',
      example: 'I ran home.',
      blankedExample: 'I _ed home.',
      source: { word: 'run', meaning: '辞書の候補の文' },
    },
  ],
}

test('空欄の例文を表示し、元の例文と元にした候補は表示しない', () => {
  const html = renderToStaticMarkup(<CardList cards={[card]} />)
  expect(html).toContain('I _ed home.')
  expect(html).not.toContain('I ran home.')
  expect(html).not.toContain('辞書の候補の文')
})
