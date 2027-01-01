import { expect, test } from 'vitest'
import { lineRange } from './line-range.ts'

const text = 'polish\n\nhello world'

test('指定した行の、先頭と末尾の位置を返す', () => {
  expect(lineRange(text, 1)).toEqual({ start: 0, end: 6 })
  expect(lineRange(text, 3)).toEqual({ start: 8, end: 19 })
})

test('空行は、長さが0の範囲になる', () => {
  expect(lineRange(text, 2)).toEqual({ start: 7, end: 7 })
})

test('行を消して、指定した行がなくなっていれば null', () => {
  expect(lineRange(text, 4)).toBeNull()
})
