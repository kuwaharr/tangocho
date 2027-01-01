import type { LookupResult } from '../server/api-types.ts'
import { selectedEntry, type Selections } from './words-to-register.ts'

/** 単語の確認のうち、警告が出ている単語の数と、登録する単語を選べる単語の数 */
export function checkSummary(results: LookupResult[], selections: Selections) {
  const warnings = results.filter((result) => {
    // 辞書にない単語は matchedWord が null のため、この条件に当てはまる
    const { word, matchedWord } = selectedEntry(result, selections)
    return matchedWord !== word
  }).length
  const choices = results.filter(({ bases }) => bases.length > 0).length
  return { warnings, choices }
}
