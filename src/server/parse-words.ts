import type { InvalidLine } from './api-types.ts'

export type ParseResult = {
  words: string[]
  invalidLines: InvalidLine[]
}

// 英字。À 以降はアクセント付きの文字の範囲で、間にある記号の × と ÷ は除いている。
// 全角の英字は含まない
const LETTER = 'A-Za-zÀ-ÖØ-öø-ſḀ-ỿ'

// 英字、ハイフン、アポストロフィだけからなり、英字を1文字以上含む
const WORD_PATTERN = new RegExp(`^[-']*[${LETTER}][-'${LETTER}]*$`)

/**
 * 1行に1つの単語が書かれた文字列を、重複のない単語の一覧に変換する。
 * 単語として使えない行は invalidLines にすべて入れる。
 */
export function parseWords(text: string): ParseResult {
  // Set は同じ値を1つだけ持ち、追加した順序を保つ
  const words = new Set<string>()
  const invalidLines: InvalidLine[] = []

  // 改行は OS によって \n、\r\n、\r の違いがある
  for (const [index, rawLine] of text.split(/\r\n|\n|\r/).entries()) {
    const line = rawLine.trim()
    if (line === '') continue

    const word = normalizeWord(line)
    if (WORD_PATTERN.test(word)) {
      words.add(word)
    } else {
      invalidLines.push({ line: index + 1, text: line })
    }
  }

  return { words: [...words], invalidLines }
}

/** 見た目が同じ単語を、同じ文字列に揃える */
function normalizeWord(line: string): string {
  // é には、1文字のものと「e とアクセント記号」の2文字のものがある。NFC は1文字に揃える
  return line.replaceAll('’', "'").normalize('NFC')
}
