import type { Card } from '../server/api-types.ts'
import { buildCsv, csvFileName } from './csv.ts'

/** カードを CSV ファイルとしてダウンロードする */
export function downloadCsv(cards: Card[]): void {
  // 文字列から作る Blob は、BOM なしの UTF-8 になる
  const blob = new Blob([buildCsv(cards)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  // download を付けたリンクを押したことにすると、ページを移動せずに保存できる
  const link = document.createElement('a')
  link.href = url
  link.download = csvFileName(new Date())
  link.click()

  URL.revokeObjectURL(url)
}
