import { describe, expect, test } from 'vitest'
import { type Blank, blankExample } from './blank-example.ts'

function blanked(word: string, usedForm: string, blank: Blank, example: string): string {
  return blankExample({ word, usedForm, blank, example })
}

describe('表記', () => {
  test.each<[string, string, Blank]>([
    ['polish', 'polish', '_'],
    ['apple', 'apples', '_s'],
    ['watch', 'watches', '_s'],
    ['child', 'children', '_s'],
    ['have', 'has', '_s'],
    ['polish', 'polished', '_ed'],
    ['study', 'studied', '_ed'],
    ['run', 'ran', '_ed'],
    ['write', 'written', '_ed'],
    ['polish', 'polishing', '_ing'],
    ['make', 'making', '_ing'],
    ['fast', 'faster', '_er'],
    ['good', 'better', '_er'],
    ['fast', 'fastest', '_est'],
    ['good', 'best', '_est'],
    ['be', 'is', '_s'],
    ['be', 'am', '_'],
    ['be', 'are', '_'],
  ])('%s を %s の形で使うと %s', (word, usedForm, blank) => {
    expect(blanked(word, usedForm, blank, `It ${usedForm} here.`)).toBe(`It ${blank} here.`)
  })

  test('登録した単語と同じ形は、返された表記にかかわらず _', () => {
    expect(blanked('put', 'put', '_ed', 'He put it down.')).toBe('He _ it down.')
    // 変化形を、そのまま登録した場合
    expect(blanked('ran', 'ran', '_ed', 'I ran home.')).toBe('I _ home.')
  })

  test('am と are は、返された表記にかかわらず _', () => {
    expect(blanked('be', 'are', '_s', 'You are kind.')).toBe('You _ kind.')
  })
})

describe('置き換える部分', () => {
  test('文の先頭の大文字は、変化とみなさない', () => {
    expect(blanked('polish', 'Polish', '_ed', 'Polish the shoes.')).toBe('_ the shoes.')
  })

  test('2回以上出てくる場合は、すべて置き換える', () => {
    expect(blanked('run', 'ran', '_ed', 'Run! He ran and ran to run.')).toBe(
      '_! He _ed and _ed to _.',
    )
  })

  test.each([
    ['party', 'The art at the party.', 'The _ at the party.'],
    ['ハイフンでつながる語', 'A state-of-the-art art room.', 'A state-of-the-art _ room.'],
    ['アクセント付きの文字が続く語', 'The artéfact is art.', 'The artéfact is _.'],
  ])('他の単語の一部は置き換えない: %s', (_name, example, expected) => {
    expect(blanked('art', 'art', '_', example)).toBe(expected)
  })

  test.each([
    ['don', "I don't know Don.", "I don't know _."],
    ['clock', "It is ten o'clock by the clock.", "It is ten o'clock by the _."],
  ])('短縮形の一部は置き換えない: %s', (word, example, expected) => {
    expect(blanked(word, word, '_', example)).toBe(expected)
  })

  test('所有格の前と、引用符で囲まれた単語は置き換える', () => {
    expect(blanked('dog', 'dog', '_', "The dog's toy says 'dog'.")).toBe("The _'s toy says '_'.")
  })

  test('アポストロフィを含む単語は、曲がった引用符で書かれていても置き換える', () => {
    expect(blanked("don't", "don't", '_', 'I don’t know.')).toBe('I _ know.')
  })

  test('アクセントの表し方が違っても置き換える', () => {
    // 2文字で表した é（e とアクセント記号）
    expect(blanked('café', 'café', '_', 'A cafe\u0301 is open.')).toBe('A _ is open.')
  })
})

describe('失敗', () => {
  test.each([
    ['例文にない', 'polished'],
    ['単語の一部にしかない', 'polis'],
    ['空', ''],
    ['正規表現の文字', '.*'],
  ])('使った形が%s', (_name, usedForm) => {
    // 登録した単語があっても、使った形がなければ失敗
    expect(() => blanked('polish', usedForm, '_ed', 'I polish my shoes.')).toThrow('例文にありません')
  })

  test('単語と違う形なのに、表記が _', () => {
    expect(() => blanked('polish', 'polished', '_', 'I polished it.')).toThrow('表記')
    expect(() => blanked('be', 'is', '_', 'It is new.')).toThrow('表記')
  })
})
