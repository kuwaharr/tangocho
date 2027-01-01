import { expect, test } from 'vitest'
import type { Entry, LookupResult } from '../server/api-types.ts'
import { checkSummary } from './check-summary.ts'

const entry = (word: string, matchedWord: string | null = word): Entry => ({
  word,
  matchedWord,
  sourceWord: matchedWord,
  candidates: matchedWord === null ? [] : [{ partsOfSpeech: [], meaning: '意味' }],
})

const result = (input: Entry, bases: Entry[] = []): LookupResult => ({
  input,
  bases,
  defaultWord: input.word,
})

test('辞書にない単語と、表記が違う単語を、警告に数える', () => {
  const results = [
    result(entry('polish')),
    result(entry('qwzx', null)),
    result(entry('english', 'English')),
  ]
  expect(checkSummary(results, new Map())).toEqual({ warnings: 2, choices: 0 })
})

test('基本形の提案がある単語を、選べる単語に数える', () => {
  const results = [result(entry('ran'), [entry('run')]), result(entry('polish'))]
  expect(checkSummary(results, new Map())).toEqual({ warnings: 0, choices: 1 })
})

test('警告は、選んでいる方の語で数える', () => {
  const results = [result(entry('Ran', 'ran'), [entry('run')])]
  expect(checkSummary(results, new Map())).toEqual({ warnings: 1, choices: 1 })
  expect(checkSummary(results, new Map([['Ran', 'run']]))).toEqual({ warnings: 0, choices: 1 })
})
