import { expect, test } from 'vitest'
import type { Entry, LookupResult } from '../server/api-types.ts'
import { wordsToRegister } from './words-to-register.ts'

const entry = (word: string): Entry => ({
  word,
  matchedWord: word,
  sourceWord: word,
  candidates: [],
})

const result = (word: string, bases: string[] = [], defaultWord = word): LookupResult => ({
  input: entry(word),
  bases: bases.map(entry),
  defaultWord,
})

const ran = result('ran', ['run'], 'run')

test('選び直していなければ、最初に選んでおく語を登録する', () => {
  expect(wordsToRegister([ran, result('saw', ['see'])], new Map())).toEqual(['run', 'saw'])
})

test('同じ単語になったら1つにまとめる', () => {
  expect(wordsToRegister([ran, result('run')], new Map())).toEqual(['run'])
})

test('選び直すと、別の単語になる', () => {
  expect(wordsToRegister([ran, result('run')], new Map([['ran', 'ran']]))).toEqual(['ran', 'run'])
})

test('大文字と小文字が違う単語は、まとめない', () => {
  expect(wordsToRegister([result('Polish'), result('polish')], new Map())).toEqual([
    'Polish',
    'polish',
  ])
})

test('オブジェクトが最初から持つ名前と同じ単語も扱える', () => {
  expect(wordsToRegister([result('constructor')], new Map())).toEqual(['constructor'])
})
