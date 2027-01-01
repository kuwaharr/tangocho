import { lineRange } from './line-range.ts'

/** 入力欄の line 行目を選択し、見える位置までスクロールする */
export function selectLine(textarea: HTMLTextAreaElement, line: number) {
  const range = lineRange(textarea.value, line)
  if (!range) return

  // 長い行は折り返すため、行の位置は行番号から計算できない。
  // その行までを入れた複製で高さを測る。入力欄の値は書き換えないので、元に戻す操作に影響しない
  const copy = textarea.cloneNode() as HTMLTextAreaElement
  copy.removeAttribute('id')
  copy.value = textarea.value.slice(0, range.end)
  textarea.after(copy)
  const bottom = copy.scrollHeight
  copy.remove()

  textarea.focus()
  textarea.setSelectionRange(range.start, range.end)
  // 選んだ行が、入力欄の中ほどに来るようにする
  textarea.scrollTop = bottom - textarea.clientHeight / 2
}
