// API の応答の型。画面とサーバーの両方から使う

export type InvalidLine = {
  /** 空行も含めて1から数えた行番号 */
  line: number
  /** 前後の空白を除いた行の内容 */
  text: string
}

export type Candidate = { partsOfSpeech: string[]; meaning: string }

export type Entry = {
  /** 登録する語。input では入力した表記のまま */
  word: string
  /** 辞書で見つかった見出し語。なければ null。word と違えば、大文字と小文字の違いを警告する */
  matchedWord: string | null
  /** 候補を取り出した見出し語。matchedWord と違えば、その語を表示する。なければ null */
  sourceWord: string | null
  /** 辞書にない単語では空 */
  candidates: Candidate[]
}

export type LookupResult = {
  input: Entry
  /** 提案する基本形。提案がなければ空 */
  bases: Entry[]
  /** 最初に選んでおく語（input.word か、bases のどれかの word） */
  defaultWord: string
}

export type Card = {
  word: string
  /** 重要な順に並べた1〜3個の意味 */
  meanings: Meaning[]
}

export type Meaning = {
  partOfSpeech: string
  meaning: string
  example: string
  /** example の対象の単語を空欄にした例文。CSV にはこちらを入れる */
  blankedExample: string
  /** 意味の元にした辞書の候補と、その見出し語。辞書にない単語では null */
  source: { word: string; meaning: string } | null
}

export type WordsSuccess = { results: LookupResult[] }

export type WordsError =
  | { error: 'invalid_lines'; lines: InvalidLine[] }
  | { error: 'no_words' }
  | { error: 'too_many_words'; count: number; limit: number }
  | { error: 'invalid_request' }

export type CardsSuccess = { card: Card }

export type CardsError = {
  error: 'invalid_request' | 'authentication_failed' | 'busy' | 'creation_failed'
}
