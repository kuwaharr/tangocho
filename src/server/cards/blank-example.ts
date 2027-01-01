// 例文の中の対象の単語を空欄にする（CARD-9〜CARD-11）。
// 空欄の例文も Claude に書かせると元の例文と食い違うおそれがあるため、ここで作る

/** 空欄の表記。実際のつづりではなく、変化の種類を表す */
export const BLANKS = ['_', '_s', '_ed', '_ing', '_er', '_est'] as const

export type Blank = (typeof BLANKS)[number]

type Input = {
  example: string
  /** 登録した単語 */
  word: string
  /** 例文で使った単語の形 */
  usedForm: string
  /** usedForm を置き換える表記 */
  blank: Blank
}

/** 例文の中の usedForm と word を、すべて空欄にする。正しく作れない場合は例外を投げる */
export function blankExample({ example, word, usedForm, blank }: Input): string {
  const text = normalize(example)
  const target = normalize(word)
  const used = normalize(usedForm).trim()

  const usedBlank = blankFor(target, used, blank)
  if (usedBlank === '_' && !isSame(used, target) && !isAmOrAre(target, used)) {
    throw new Error(`単語と違う形なのに、表記が「_」です（${used}）`)
  }

  // 1回の置き換えで両方を扱う。長い形を先に調べて、短い形が一部に当たらないようにする
  const forms = [used, target].filter((form) => form !== '').sort((a, b) => b.length - a.length)
  let foundUsedForm = false
  const blanked = text.replace(wholeWord(forms), (match) => {
    if (isSame(match, used)) foundUsedForm = true
    return isSame(match, target) ? '_' : usedBlank
  })

  if (!foundUsedForm) {
    throw new Error(`使った形が例文にありません（${used}）`)
  }
  return blanked
}

/** usedForm を置き換える表記を決める */
function blankFor(word: string, usedForm: string, blank: Blank): Blank {
  // 形が変わっていなければ、返された表記にかかわらず「_」。am と are には当てはまる語尾がない
  return isSame(usedForm, word) || isAmOrAre(word, usedForm) ? '_' : blank
}

function isAmOrAre(word: string, usedForm: string): boolean {
  return isSame(word, 'be') && (isSame(usedForm, 'am') || isSame(usedForm, 'are'))
}

// 大文字と小文字の違いは、変化とみなさない
function isSame(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase()
}

// 見た目が同じ文字を揃える。単語の入力（parse-words.ts）と同じ揃え方
function normalize(text: string): string {
  return text.replaceAll('’', "'").normalize('NFC')
}

// 単語の一部になる文字。アクセント記号、数字、ハイフンを含む
const PART = '[\\p{L}\\p{M}\\p{N}-]'

/**
 * どれかの形が、1つの単語として現れる部分に一致する正規表現。
 * don't のような短縮形は1つの単語とみなす。所有格の 's の前は、単語の区切りとする
 */
function wholeWord(forms: string[]): RegExp {
  const before = `(?<!${PART}|\\p{L}')`
  const after = `(?!${PART}|'(?!s(?!${PART}))\\p{L})`
  const alternatives = forms.map(escapeRegExp).join('|')
  return new RegExp(`${before}(?:${alternatives})${after}`, 'giu')
}

// 正規表現で特別な意味を持つ文字を、そのままの文字として扱う
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
