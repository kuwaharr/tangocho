import { describe, expect, test } from 'vitest'
import { parseWords } from './parse-words.ts'

describe('入力の変換', () => {
  test.each([
    ['複数の単語を入力の順に返す', 'banana\napple', ['banana', 'apple']],
    ['空行と前後の空白を取り除く', '\n  apple \n \t\n\u3000book\n', ['apple', 'book']],
    ['Windows の改行（CRLF）で分ける', 'apple\r\nbook\r\n', ['apple', 'book']],
    ['ハイフンとアポストロフィを使える', "well-known\no'clock", ['well-known', "o'clock"]],
    ['先頭や末尾のアポストロフィとハイフンを使える', "'tis\npre-", ["'tis", 'pre-']],
    ['曲がったアポストロフィを置き換えて重複とみなす', "o’clock\no'clock", ["o'clock"]],
    ['アクセント付きの文字を使える', 'café\nnaïve\nÉclair', ['café', 'naïve', 'Éclair']],
    ['アクセント付きの文字を NFC に揃えて重複とみなす', 'cafe\u0301\ncaf\u00e9', ['caf\u00e9']],
    ['重複した単語を最初の1つにまとめる', 'apple\nbook\napple', ['apple', 'book']],
    ['大文字と小文字を区別する', 'Polish\npolish', ['Polish', 'polish']],
    ['空の入力では空の一覧を返す', '', []],
    ['空白だけの入力では空の一覧を返す', ' \n\n ', []],
  ])('%s', (_name, text, words) => {
    expect(parseWords(text)).toEqual({ words, invalidLines: [] })
  })
})

describe('入力の検査', () => {
  test.each([
    ['熟語', 'look up'],
    ['日本語', 'りんご'],
    ['数字', '123'],
    ['数字を含む単語', 'mp3'],
    ['記号だけ', "-'"],
    ['使えない記号を含む単語', 'apple,'],
    ['アクセント付きの文字の間にある記号', 'a×b'],
    ['全角の英字', 'ａｐｐｌｅ'],
  ])('%sの行を問題のある行として返す', (_name, text) => {
    expect(parseWords(text)).toEqual({ words: [], invalidLines: [{ line: 1, text }] })
  })

  test('問題のあるすべての行を、空行も含めた行番号と元の内容で返す', () => {
    const { invalidLines } = parseWords('apple\n\n  look up  \r\nbook\n\nりんご\nit’s 5')

    expect(invalidLines).toEqual([
      { line: 3, text: 'look up' },
      { line: 6, text: 'りんご' },
      { line: 7, text: 'it’s 5' },
    ])
  })
})
