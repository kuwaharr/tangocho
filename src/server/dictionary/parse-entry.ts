// EJDict の1行（見出し語、タブ、訳語）を、扱いやすい形に変換する。
// 記法は配布元の docs/dictionary-tags.md と docs/dictionary-notations.md を参照

import type { Candidate } from '../api-types.ts'

/** 1つの語義 */
export type Sense = {
  candidate: Candidate
  /** 他の語の変化形だと示すだけの語義なら、その基本形。それ以外は空 */
  bases: string[]
  /** 「=dispatch」のように他の語を指すだけの語義なら、指している語。それ以外は空 */
  references: string[]
}

export type Entry = { headwords: string[]; senses: Sense[] }

const PARTS_OF_SPEECH = new Map(
  Object.entries({
    名: 'n', C: 'n', U: 'n', 固: 'n',
    動: 'v', 自: 'v', 他: 'v',
    形: 'adj', 副: 'adv', 代: 'pron', 前: 'prep', 接: 'conj', 間: 'interj',
    助: 'aux', 冠: 'art', 縮: 'contr', 接頭: 'prefix', 接尾: 'suffix',
  }),
)

/** カードや画面で使う品詞の分類（DICT-2） */
export const PART_OF_SPEECH_NAMES = [...new Set(PARTS_OF_SPEECH.values())]

export function parseLine(line: string): Entry {
  const [headword = '', body = ''] = line.split('\t')
  return {
    headwords: headword.split(',').map((word) => word.trim()).filter((word) => word !== ''),
    // 語義の区切りは、前後に空白のある / だけ
    senses: body.split(' / ').map(parseSense).filter((sense) => sense.candidate.meaning !== ''),
  }
}

function parseSense(text: string): Sense {
  // 【】の中は発音記号
  let rest = text.replace(/【[^】]*】/g, '').trim()

  // 先頭に並ぶ《》のタグから、品詞だけを取り出す。それ以外のタグは意味に残す
  const partsOfSpeech = new Set<string>()
  const otherTags: string[] = []
  let match: RegExpExecArray | null
  while ((match = /^《([^》]*)》\s*/.exec(rest))) {
    const partOfSpeech = PARTS_OF_SPEECH.get(match[1]!)
    if (partOfSpeech) partsOfSpeech.add(partOfSpeech)
    else otherTags.push(match[0].trim())
    rest = rest.slice(match[0].length)
  }

  const meaning = (otherTags.join('') + rest).trim()
  return {
    candidate: { partsOfSpeech: [...partsOfSpeech], meaning },
    // 「《be の仮定法過去》」のように、全体がタグの形の語義もあるため、meaning 全体も調べる
    bases: findBases(rest === '' ? meaning.replace(/^《(.*)》$/, '$1') : rest),
    references: findReferences(rest),
  }
}

const WORD = "[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'-]*"
// 「(そろばん)」のような補足。「(目的地(点); 限界)」のように、括弧が1段入れ子になることがある
const NOTE = '\\((?:[^()]|\\([^()]*\\))*\\)'
// 基本形の後には、補足（前に空白があることもある）や、「1,2」のような番号が付くことがある
const BASE = `『?${WORD}』?(?:\\s*${NOTE}|\\d(?:,\\d)*)?`
// 変化形の書き方に使われる語句。これだけでできている部分を「〜の」の後に認める
const FORM_PARTS =
  '過去|現在|分詞|複数|単数|比較級|最上級|直説法|仮定法|[一二三]人称|および|一つ|[形と一二三の・,]|《[^》]*》'

const INFLECTION_PATTERN = new RegExp(
  '^(?:\\([^()]*\\))?' + // 「(フランス語)」のような前の補足
    '(?:=(?:[^,]+,\\s*)?)?' + // 「=could の…」「=had, haveの…」のような書き方
    `(${BASE}(?:\\s*,\\s*${BASE})*)` + // 基本形。「ax, axe」のように複数並ぶことがある
    `\\s*(?:動詞)?の((?:\\s|${FORM_PARTS})+)` +
    `(?:;比較級は『?${WORD}』?)?` + // 「littleの最上級;比較級はless」のような書き方
    '(?:\\([^()]*\\))*$', // 「(=dived)」のような後ろの補足
)

/** 語義の全体が「run の過去形」のような形なら、基本形を返す */
function findBases(text: string): string[] {
  // 「(Wの最上級)」のように全体が括弧で囲まれている語義や、後に「=farthest」が続く語義もある
  const unwrapped = text.replace(/^\(([^()]*)\)(?:=[A-Za-z'-]+)?$/, '$1')
  const match = INFLECTION_PATTERN.exec(unwrapped)
  if (!match || !/過去|分詞|複数|単数|比較級|最上級/.test(match[2]!)) return []

  const names = match[1]!.replace(new RegExp(`${NOTE}|\\d+(?:,\\d+)*|[『』]`, 'g'), '')
  return names.split(',').map((name) => name.trim())
}

// 「=」の後の「garbage can」「artist2」「acquaintance 2」「W(補足)」「W《名》3」など
const TARGET_PATTERN =
  /^『?([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ' .,-]*?)』?\s*(?:\d+(?:,\d+)*)?\s*(?:\([^()]*\))?\s*(?:《[^》]*》\s*\d*)?$/

/** 語義の全体が他の語を指すだけなら、指している語を返す */
function findReferences(text: string): string[] {
  if (!text.startsWith('=')) return []

  // 「=often =oftentimes」のように、1つの語義で複数の語を指すことがある
  const matches = text.slice(1).trim().split(/\s+=\s*/).map((part) => TARGET_PATTERN.exec(part))
  if (matches.some((match) => !match)) return []

  return matches
    .flatMap((match) => match![1]!.split(','))
    .map((name) => name.trim())
    .filter((name) => name !== '')
}
