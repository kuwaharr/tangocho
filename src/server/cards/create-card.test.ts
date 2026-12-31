import { describe, expect, test } from 'vitest'
import type { Candidate, Entry } from '../api-types.ts'
import { type AskClaude, createCard } from './create-card.ts'

function entry(candidates: Candidate[], word = 'polish'): Entry {
  const found = candidates.length > 0 ? word : null
  return { word, matchedWord: found, sourceWord: found, candidates }
}

type Reply = Awaited<ReturnType<AskClaude>>
type Output = NonNullable<Reply['parsed_output']>

/** 決めた内容を返す、Claude の代わり */
function fakeClaude(output: Partial<Output> = {}, stop_reason = 'end_turn'): AskClaude {
  return async () => ({
    stop_reason,
    parsed_output: {
      candidateNumber: 1,
      partOfSpeech: '名詞',
      meaning: '磨く',
      example: 'I polish my shoes.',
      ...output,
    },
  })
}

const verb = { partsOfSpeech: ['動詞'], meaning: '…を『磨く』' }

describe('品詞と元にした候補', () => {
  test('候補の品詞が1つなら、その品詞を使う', async () => {
    expect(await createCard(entry([verb]), fakeClaude())).toEqual({
      word: 'polish',
      partOfSpeech: '動詞',
      meaning: '磨く',
      example: 'I polish my shoes.',
      source: { word: 'polish', meaning: '…を『磨く』' },
    })
  })

  test.each([
    ['複数', ['名詞', '動詞']],
    ['なし', []],
  ])('候補の品詞が%sなら、Claude が決めたものを使う', async (_name, partsOfSpeech) => {
    // 候補の先頭の品詞と違う答えにして、どちらを使ったか区別できるようにする
    const ask = fakeClaude({ partOfSpeech: '形容詞' })
    const card = await createCard(entry([{ partsOfSpeech, meaning: '意味' }]), ask)

    expect(card.partOfSpeech).toBe('形容詞')
  })

  test('番号で選ばれた候補を元にする', async () => {
    const other = { partsOfSpeech: ['名詞'], meaning: 'つや' }
    const card = await createCard(entry([verb, other]), fakeClaude({ candidateNumber: 2 }))

    expect(card.source?.meaning).toBe('つや')
  })

  test('他の見出し語から取り出した候補は、その見出し語を元にした語にする', async () => {
    const despatch = { ...entry([verb], 'despatch'), sourceWord: 'dispatch' }
    const card = await createCard(despatch, fakeClaude())

    expect(card).toMatchObject({ word: 'despatch', source: { word: 'dispatch' } })
  })

  test('辞書にない単語では、元にした候補がない', async () => {
    const card = await createCard(entry([], 'apples'), fakeClaude({ candidateNumber: null }))

    expect(card).toMatchObject({ word: 'apples', partOfSpeech: '名詞', source: null })
  })
})

describe('依頼の内容', () => {
  test('単語、見出し語、番号を付けた候補を渡す', async () => {
    let prompt = ''
    const ran = { ...entry([verb], 'ran'), sourceWord: 'run' }
    await createCard(ran, async (request) => {
      prompt = request.prompt
      return fakeClaude()(request)
    })

    expect(prompt).toBe('単語: ran\n見出し語: run\n辞書の候補:\n1. 【動詞】…を『磨く』')
  })
})

describe('失敗として扱う応答', () => {
  test.each([0, 2, -1, null])('候補の番号が %s', async (candidateNumber) => {
    await expect(createCard(entry([verb]), fakeClaude({ candidateNumber }))).rejects.toThrow('番号')
  })

  test('候補がないのに番号がある', async () => {
    await expect(createCard(entry([]), fakeClaude({ candidateNumber: 1 }))).rejects.toThrow('番号')
  })

  test.each([{ meaning: '' }, { meaning: '  ' }, { example: '' }])('空の項目: %o', async (output) => {
    await expect(createCard(entry([verb]), fakeClaude(output))).rejects.toThrow('空')
  })

  test.each(['max_tokens', 'refusal'])('stop_reason が %s', async (stopReason) => {
    await expect(createCard(entry([verb]), fakeClaude({}, stopReason))).rejects.toThrow(stopReason)
  })

  test('応答の内容がない', async () => {
    const empty: AskClaude = async () => ({ stop_reason: 'end_turn', parsed_output: null })

    await expect(createCard(entry([verb]), empty)).rejects.toThrow('応答')
  })
})
