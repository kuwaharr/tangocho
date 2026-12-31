// POST /api/words の応答の型。画面とサーバーの両方から使う

export type InvalidLine = {
  /** 空行も含めて1から数えた行番号 */
  line: number
  /** 前後の空白を除いた行の内容 */
  text: string
}

export type Candidate = { partsOfSpeech: string[]; meaning: string }

export type WordsSuccess = { words: string[] }

export type WordsError =
  | { error: 'invalid_lines'; lines: InvalidLine[] }
  | { error: 'no_words' }
  | { error: 'invalid_request' }
