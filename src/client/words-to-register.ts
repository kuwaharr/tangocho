import type { Entry, LookupResult } from '../server/api-types.ts'

/** 入力した語ごとに、利用者が選んだ語。まだ選び直していない語は含まない */
export type Selections = ReadonlyMap<string, string>

/** 入力した語と基本形の提案のうち、選ばれている方を返す */
export function selectedEntry(result: LookupResult, selections: Selections): Entry {
  const word = selections.get(result.input.word) ?? result.defaultWord
  return result.bases.find((base) => base.word === word) ?? result.input
}

/** 選んだ結果から、登録する単語の一覧を作る。重複した単語は1つにまとめる */
export function wordsToRegister(results: LookupResult[], selections: Selections): string[] {
  return [...new Set(results.map((result) => selectedEntry(result, selections).word))]
}
