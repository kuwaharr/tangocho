// 辞書の検索。大文字と小文字の違い、変化形、他の語への参照を扱う

import type { Candidate, Entry, LookupResult } from '../api-types.ts'
import { parseLine, type Sense } from './parse-entry.ts'

export type Dictionary = { lookup(word: string): LookupResult }

/** 候補と、それを取り出した見出し語 */
type Resolved = { sourceWord: string; candidates: Candidate[] }

export function createDictionary(lines: Iterable<string>): Dictionary {
  // 見出し語から語義を引く。Map は追加した順序（辞書での順序）を保つ
  const sensesByWord = new Map<string, Sense[]>()
  // 小文字にした語から、見出し語を引く
  const wordsByLowerCase = new Map<string, string[]>()

  for (const line of lines) {
    const { headwords, senses } = parseLine(line)
    for (const headword of headwords) {
      const word = headword.normalize('NFC')
      const existing = sensesByWord.get(word)
      if (existing) {
        existing.push(...senses)
        continue
      }
      sensesByWord.set(word, [...senses])

      const lower = word.toLowerCase()
      wordsByLowerCase.set(lower, [...(wordsByLowerCase.get(lower) ?? []), word])
    }
  }

  /** 入力どおりの表記で探し、なければ大文字と小文字の違いを無視して探す */
  function findHeadword(word: string): string | null {
    if (sensesByWord.has(word)) return word

    const lower = word.toLowerCase()
    const words = wordsByLowerCase.get(lower) ?? []
    const capitalized = lower.charAt(0).toUpperCase() + lower.slice(1)
    // すべて小文字の語、先頭だけが大文字の語、辞書での順序が先の語、の順に優先する
    return (
      words.find((w) => w === lower) ?? words.find((w) => w === capitalized) ?? words[0] ?? null
    )
  }

  /**
   * 見出し語の候補を取り出す。参照が循環するか、指している語がなければ null。
   * visited は、たどった見出し語。同じ語に戻ったら打ち切る
   */
  function resolve(headword: string, visited = new Set<string>()): Resolved | null {
    if (visited.has(headword)) return null
    visited.add(headword)

    const senses = sensesByWord.get(headword) ?? []
    let own = senses.filter((sense) => sense.bases.length === 0)

    // 変化形だと示すだけの語義しかなければ、基本形の候補を使う
    if (own.length === 0) {
      for (const name of senses.flatMap((sense) => sense.bases)) {
        const base = findHeadword(name)
        const resolved = base === null ? null : resolve(base, visited)
        if (resolved) return resolved
      }
      // 基本形が辞書になければ、「〜の過去形」という語義をそのまま候補にする
      own = senses
    }

    // すべての語義が他の語を指すだけなら、順にたどる
    if (own.length > 0 && own.every((sense) => sense.references.length > 0)) {
      for (const name of own.flatMap((sense) => sense.references)) {
        const target = findHeadword(name)
        const resolved = target === null ? null : resolve(target, visited)
        if (resolved) return resolved
      }
      return null
    }

    return { sourceWord: headword, candidates: own.map((sense) => sense.candidate) }
  }

  function toEntry(word: string): Entry {
    const headword = findHeadword(word)
    const resolved = headword === null ? null : resolve(headword)
    // 候補がなければ、辞書にない単語として扱う
    if (!resolved || resolved.candidates.length === 0) {
      return { word, matchedWord: null, sourceWord: null, candidates: [] }
    }
    return { word, matchedWord: headword, ...resolved }
  }

  /** 変化形だと示す語義から、提案する基本形を辞書での順に集める */
  function findBaseEntries(headword: string): Entry[] {
    const entries = new Map<string, Entry>()
    for (const name of (sensesByWord.get(headword) ?? []).flatMap((sense) => sense.bases)) {
      const entry = toEntry(name)
      // 辞書にない基本形と、入力した語そのものは提案しない
      if (entry.matchedWord === null || entry.matchedWord === headword) continue
      entries.set(entry.word, entry)
    }
    return [...entries.values()]
  }

  return {
    lookup(word) {
      const input = toEntry(word)
      const headword = findHeadword(word)
      const bases = headword === null ? [] : findBaseEntries(headword)
      // 変化形のほかに意味がなければ、基本形を最初から選ぶ
      const onlyInflection =
        headword !== null &&
        (sensesByWord.get(headword) ?? []).every((sense) => sense.bases.length > 0)

      return { input, bases, defaultWord: (onlyInflection && bases[0]?.word) || word }
    },
  }
}
