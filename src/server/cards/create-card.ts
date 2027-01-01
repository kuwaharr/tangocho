// 1つの単語のカードを作る。Claude への依頼の内容と、応答の検査を扱う。
// Claude API の呼び出しは引数で受け取り、テストでは差し替える

import { z } from 'zod'
import type { Card, Entry, Meaning } from '../api-types.ts'
import { PART_OF_SPEECH_NAMES } from '../dictionary/parse-entry.ts'
import { BLANKS, blankExample } from './blank-example.ts'

// カードに載せる意味の数の上限
const MAX_MEANINGS = 3

const MeaningReply = z.object({
  candidateNumber: z
    .number()
    .int()
    .nullable()
    .describe('元にした辞書の候補の番号。候補がない場合は null'),
  partOfSpeech: z.enum(PART_OF_SPEECH_NAMES).describe('この意味の品詞'),
  meaning: z.string().describe('2、3語の日本語の意味。「、」で区切る'),
  example: z.string().describe('この意味で単語を使った英語の例文1つ'),
  usedForm: z.string().describe('例文で使った対象の単語の形。例文に書いたとおりにする'),
  blank: z.enum(BLANKS).describe('usedForm の変化の種類を表す空欄の表記'),
})

/** Claude に返してもらう形。応答の検査と型にも使う */
export const CardReply = z.object({
  // API は配列の個数の上限を指定できないため、数は受け取った後に調べる
  meanings: z.array(MeaningReply).describe('重要な順に並べた1〜3個の意味'),
})

export type AskClaude = (request: { system: string; prompt: string }) => Promise<{
  stop_reason: string | null
  parsed_output: z.infer<typeof CardReply> | null
}>

const SYSTEM = `あなたは、日本語話者の英語学習者向けの単語カードを作ります。

- 意味の選択: 学習者が覚えるべき意味を、重要な順に1〜3個選びます。性質が明らかに違う意味だけを分け、近い意味は1つにまとめます。1つで足りる単語は1つのままにし、無理に増やしません。
- 元にした候補: 辞書の候補がある場合は、意味ごとに、元にした候補の番号を1つ返します。複数の候補を1つの意味にまとめた場合は、最も近い候補の番号にします。1つの候補に性質の違う意味が含まれる場合は、複数の意味で同じ番号を使ってかまいません。候補がない場合は、番号を null にします。
- 日本語の意味: 元にした候補を基に、『』《》…などの記号や補足を除いて、ニュアンスが伝わる2、3語を「、」で区切って書きます（例: 磨く、つやを出す）。1語で足りる場合は1語にします。同じ意味の範囲であれば、候補にない語を補ってかまいません。品詞は書きません。
- 品詞: 意味ごとに、その品詞を次の略号で返します。辞書の候補の品詞も同じ略号です。n（名詞）、v（動詞）、adj（形容詞）、adv（副詞）、pron（代名詞）、prep（前置詞）、conj（接続詞）、interj（間投詞）、aux（助動詞）、art（冠詞）、contr（短縮形）、prefix（接頭辞）、suffix（接尾辞）
- 例文: 意味ごとに、その意味で単語を使った、短く自然な英文を1つ書きます。単語以外の部分には、やさしい語を使います。対象の単語は、登録した形（「単語」に書かれた形）か、複数形、三単現、過去形、過去分詞、ing 形、比較級、最上級のどれかの形で使います。I に対する me のような、これ以外の形は使いません。1つの例文で対象の単語を使うのは1回だけにします。単語が短縮形でなければ、don't のような短縮形の一部にしません。ただし、単語が見出し語の変化形（ran は run の過去形）の場合は、例文で単語の形をそのまま使います。
- 使った形と空欄の表記: 意味ごとに、例文で使った対象の単語の形（usedForm）と、次のうちどれに当たるか（blank）を返します。表記はつづりではなく変化の種類を表し、不規則な変化も同じです。_（登録した単語と同じ形。大文字と小文字の違いは無視する）、_s（複数形と三単現。has も含む）、_ed（過去形と過去分詞。ran、written も含む）、_ing（ing 形）、_er（比較級。better も含む）、_est（最上級。best も含む）。単語が be の場合、is は _s、am と are は _ です。`

/** 単語と辞書の検索結果（entry）から、カードを1枚作る。作れなければ例外を投げる */
export async function createCard(entry: Entry, ask: AskClaude): Promise<Card> {
  const { word } = entry
  const reply = await ask({ system: SYSTEM, prompt: buildPrompt(entry) })

  // 途中で切れた場合や、回答を断られた場合は end_turn にならない
  if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) {
    throw new Error(`使える応答がありません（stop_reason: ${reply.stop_reason}）`)
  }

  // 重要な順に並んでいるため、多すぎる場合は先頭から使う
  const meanings = reply.parsed_output.meanings.slice(0, MAX_MEANINGS)
  if (meanings.length === 0) {
    throw new Error('意味がありません')
  }

  // 1つでも検査に通らなければ例外になる。一部の意味が欠けたカードは作らない
  return { word, meanings: meanings.map((meaning) => toMeaning(meaning, entry)) }
}

/** 応答の1つの意味を検査して、カードの意味にする。使えなければ例外を投げる */
function toMeaning(
  reply: z.infer<typeof MeaningReply>,
  { word, sourceWord, candidates }: Entry,
): Meaning {
  const { candidateNumber, partOfSpeech } = reply
  const meaning = toSingleLine(reply.meaning)
  const example = toSingleLine(reply.example)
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
    // 辞書の品詞が1つに決まる場合は、辞書を優先する
    partOfSpeech: dictionaryParts.length === 1 ? dictionaryParts[0]! : partOfSpeech,
    meaning,
    example,
    // 空欄を正しく作れない場合は例外になる
    blankedExample: blankExample({ example, word, usedForm: reply.usedForm, blank: reply.blank }),
    source:
      candidate && sourceWord !== null ? { word: sourceWord, meaning: candidate.meaning } : null,
  }
}

// CSV では1行が1つの意味や例文に対応するため、中の改行は空白にする
function toSingleLine(text: string): string {
  return text.trim().replace(/[\r\n]+/g, ' ')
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
