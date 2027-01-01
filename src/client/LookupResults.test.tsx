import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import type { Entry, LookupResult } from '../server/api-types.ts'
import { LookupResults } from './LookupResults.tsx'

const entry = (word: string, meanings = ['意味']): Entry => ({
  word,
  matchedWord: meanings.length > 0 ? word : null,
  sourceWord: meanings.length > 0 ? word : null,
  candidates: meanings.map((meaning) => ({ partsOfSpeech: [], meaning })),
})

const result = (input: Entry, bases: Entry[] = []): LookupResult => ({
  input,
  bases,
  defaultWord: input.word,
})

const render = (...results: LookupResult[]) =>
  renderToStaticMarkup(<LookupResults results={results} cardArea={null} />)

test('最初の候補は折りたたまず、2件目からを折りたたむ', () => {
  const html = render(result(entry('polish', ['磨く', 'つや', '上品さ'])))
  const [shown, folded] = html.split('<details>')
  expect(shown).toContain('磨く')
  expect(shown).not.toContain('つや')
  expect(folded).toContain('辞書からの他の候補（2件）')
  expect(folded).toContain('つや')
  expect(folded).toContain('上品さ')
})

test('候補が1件なら、折りたたみを表示しない', () => {
  const html = render(result(entry('polish', ['磨く'])))
  expect(html).toContain('磨く')
  expect(html).not.toContain('<details>')
})

test('警告と選べる単語の数を、見出しの横に表示する', () => {
  const html = render(result(entry('qwzx', [])), result(entry('ran'), [entry('run')]))
  expect(html).toContain('aria-label="警告: 1件"')
  expect(html).toContain('aria-label="選択できる単語: 1件"')
})

test('0件の数は表示しない', () => {
  const html = render(result(entry('polish')))
  expect(html).not.toContain('警告:')
  expect(html).not.toContain('選択できる単語:')
})
