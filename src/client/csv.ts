// カードから Anki に取り込む CSV を作る。画面の部品から分けて、テストできるようにする

import type { Card } from '../server/api-types.ts'
import { labeledMeaning } from './meaning-label.ts'

// Anki の取り込みの設定行。#separator は、区切り文字を使う #columns より前に置く
const HEADER = ['#separator:Comma', '#html:false', '#columns:単語,意味,例文']

/**
 * 1枚のカードを1行（CSV の1レコード）にして、設定行に続けて並べる。最後の行の後にも改行を付ける。
 * 意味と例文の項目では、1つの意味、1つの例文を1行にし、同じ順に並べる。
 * 例文は、対象の単語を空欄にしたものを入れる
 */
export function buildCsv(cards: Card[]): string {
  const rows = cards.map(({ word, meanings }) => {
    const meaningLines = meanings.map(labeledMeaning).join('\n')
    const exampleLines = meanings.map(({ blankedExample }) => blankedExample).join('\n')
    return [word, meaningLines, exampleLines].map(quote).join(',')
  })
  return [...HEADER, ...rows].map((line) => `${line}\n`).join('')
}

/** すべての項目を二重引用符で囲み、項目の中の二重引用符は2つ重ねる */
function quote(field: string): string {
  return `"${field.replaceAll('"', '""')}"`
}

/** 出力した日時（PC の現地の時刻）を付けたファイル名 */
export function csvFileName(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0')
  const day = `${date.getFullYear()}${two(date.getMonth() + 1)}${two(date.getDate())}`
  const time = `${two(date.getHours())}${two(date.getMinutes())}${two(date.getSeconds())}`
  return `tangocho-${day}-${time}.csv`
}
