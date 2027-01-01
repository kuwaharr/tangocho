// 1つの単語のカードを作る。Claude への依頼の内容と、応答の検査を扱う。
// Claude API の呼び出しは引数で受け取り、テストでは差し替える

import { z } from 'zod'
import type { Card, Entry } from '../api-types.ts'
import { PART_OF_SPEECH_NAMES } from '../dictionary/parse-entry.ts'

/** Claude に返してもらう形。応答の検査と型にも使う */
export const CardReply = z.object({
  candidateNumber: z
    .number()
    .int()
    .nullable()
    .describe('選んだ辞書の候補の番号。候補がない場合は null'),
  partOfSpeech: z.enum(PART_OF_SPEECH_NAMES).describe('カードの意味の品詞'),
  meaning: z.string().describe('短い日本語の意味'),
  example: z.string().describe('英語の例文1つ'),
})

export type AskClaude = (request: { system: string; prompt: string }) => Promise<{
  stop_reason: string | null
  parsed_output: z.infer<typeof CardReply> | null
}>

const SYSTEM = `あなたは、日本語話者の英語学習者向けの単語カードを作ります。

- 意味の選択: 辞書の候補がある場合は、学習者がまず覚えるべき主要な意味を1つ選び、その番号を返します。候補がない場合は、番号を null にします。
- 日本語の意味: 選んだ候補を基に、『』《》…などの記号や補足を除いて、短く整えます。候補にない意味は加えません。候補がない場合は、主要な意味を短く書きます。
- 品詞: 選んだ意味の品詞を、次の略号で返します。辞書の候補の品詞も同じ略号です。n（名詞）、v（動詞）、adj（形容詞）、adv（副詞）、pron（代名詞）、prep（前置詞）、conj（接続詞）、interj（間投詞）、aux（助動詞）、art（冠詞）、contr（短縮形）、prefix（接頭辞）、suffix（接尾辞）
- 例文: 返した意味で単語を使った、短く自然な英文を1つ書きます。単語以外の部分には、やさしい語を使います。文に合わせて単語を活用してかまいません。ただし、単語が見出し語の変化形（ran は run の過去形）の場合は、例文で単語の形をそのまま使います。`

/** 単語と辞書の検索結果（entry）から、カードを1枚作る。作れなければ例外を投げる */
export async function createCard(entry: Entry, ask: AskClaude): Promise<Card> {
  const { word, sourceWord, candidates } = entry
  const reply = await ask({ system: SYSTEM, prompt: buildPrompt(entry) })

  // 途中で切れた場合や、回答を断られた場合は end_turn にならない
  if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) {
    throw new Error(`使える応答がありません（stop_reason: ${reply.stop_reason}）`)
  }

  const { candidateNumber, partOfSpeech } = reply.parsed_output
  const meaning = reply.parsed_output.meaning.trim()
  const example = reply.parsed_output.example.trim()
  if (meaning === '' || example === '') {
    throw new Error('意味か例文が空です')
  }

  // 辞書にない単語では null、ある単語では 1 から候補の数までの番号が正しい
  const candidate = candidateNumber === null ? undefined : candidates[candidateNumber - 1]
  const isValidNumber = candidates.length === 0 ? candidateNumber === null : candidate !== undefined
  if (!isValidNumber) {
    throw new Error(`候補の番号が範囲外です（${candidateNumber}）`)
  }

  const dictionaryParts = candidate?.partsOfSpeech ?? []
  return {
    word,
    meanings: [
      {
        // 辞書の品詞が1つに決まる場合は、辞書を優先する
        partOfSpeech: dictionaryParts.length === 1 ? dictionaryParts[0]! : partOfSpeech,
        meaning,
        example,
        source:
          candidate && sourceWord !== null
            ? { word: sourceWord, meaning: candidate.meaning }
            : null,
      },
    ],
  }
}

function buildPrompt({ word, sourceWord, candidates }: Entry): string {
  if (candidates.length === 0) {
    return `単語: ${word}\n辞書の候補: なし（辞書にない単語です）`
  }
  const list = candidates.map(({ partsOfSpeech, meaning }, index) => {
    const parts = partsOfSpeech.join('・') || '品詞の記載なし'
    return `${index + 1}. 【${parts}】${meaning}`
  })
  return `単語: ${word}\n見出し語: ${sourceWord}\n辞書の候補:\n${list.join('\n')}`
}
