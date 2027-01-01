/** line 行目（1から数える）の、先頭と末尾の位置。その行がなければ null */
export function lineRange(text: string, line: number) {
  const lines = text.split('\n')
  const target = lines[line - 1]
  if (target === undefined) return null
  // 前の行の文字数に、改行の1文字ずつを足す
  const start = lines.slice(0, line - 1).reduce((sum, previous) => sum + previous.length + 1, 0)
  return { start, end: start + target.length }
}
