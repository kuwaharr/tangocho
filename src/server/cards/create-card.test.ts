import { describe, expect, test } from 'vitest'
import type { Candidate, Entry } from '../api-types.ts'
import { type AskClaude, createCard } from './create-card.ts'

function entry(candidates: Candidate[], word = 'polish'): Entry {
  const found = candidates.length > 0 ? word : null
  return { word, matchedWord: found, sourceWord: found, candidates }
}

type Reply = Awaited<ReturnType<AskClaude>>
type Output = NonNullable<Reply['parsed_output']>['meanings'][number]

function meaningReply(output: Partial<Output> = {}): Output {
  return {
    candidateNumber: 1,
    partOfSpeech: 'n',
    meaning: '磨く',
    example: 'I polish my shoes.',
    usedForm: 'polish',
    blank: '_',
    ...output,
  }
}

/** 決めた意味の一覧を返す、Claude の代わり */
function fakeMeanings(meanings: Output[], stop_reason = 'end_turn'): AskClaude {
  return async () => ({ stop_reason, parsed_output: { meanings } })
}

/** 意味を1つだけ返す、Claude の代わり */
function fakeClaude(output: Partial<Output> = {}, stop_reason = 'end_turn'): AskClaude {
  return fakeMeanings([meaningReply(output)], stop_reason)
}

/** 例文でその単語を使う場合の、例文と使った形 */
function using(word: string): Partial<Output> {
  return { example: `I ${word} it.`, usedForm: word }
}

const verb = { partsOfSpeech: ['v'], meaning: '…を『磨く』' }

describe('品詞と元にした候補', () => {
  test('候補の品詞が1つなら、その品詞を使う', async () => {
    expect(await createCard(entry([verb]), fakeClaude())).toEqual({
      word: 'polish',
      meanings: [
        {
          partOfSpeech: 'v',
          meaning: '磨く',
          example: 'I polish my shoes.',
          blankedExample: 'I _ my shoes.',
          source: { word: 'polish', meaning: '…を『磨く』' },
        },
      ],
    })
  })

  test.each([
    ['複数', ['n', 'v']],
    ['なし', []],
  ])('候補の品詞が%sなら、Claude が決めたものを使う', async (_name, partsOfSpeech) => {
    // 候補の先頭の品詞と違う答えにして、どちらを使ったか区別できるようにする
    const ask = fakeClaude({ partOfSpeech: 'adj' })
    const card = await createCard(entry([{ partsOfSpeech, meaning: '意味' }]), ask)

    expect(card.meanings[0]?.partOfSpeech).toBe('adj')
  })

  test('番号で選ばれた候補を元にする', async () => {
    const other = { partsOfSpeech: ['n'], meaning: 'つや' }
    const card = await createCard(entry([verb, other]), fakeClaude({ candidateNumber: 2 }))

    expect(card.meanings[0]?.source?.meaning).toBe('つや')
  })

  test('他の見出し語から取り出した候補は、その見出し語を元にした語にする', async () => {
    const despatch = { ...entry([verb], 'despatch'), sourceWord: 'dispatch' }
    const card = await createCard(despatch, fakeClaude(using('despatch')))

    expect(card).toMatchObject({ word: 'despatch', meanings: [{ source: { word: 'dispatch' } }] })
  })

  test('辞書にない単語では、元にした候補がない', async () => {
    const ask = fakeClaude({ candidateNumber: null, ...using('apples') })
    const card = await createCard(entry([], 'apples'), ask)

    expect(card).toMatchObject({ word: 'apples', meanings: [{ partOfSpeech: 'n', source: null }] })
  })
})

describe('複数の意味', () => {
  const noun = { partsOfSpeech: ['n'], meaning: 'つや' }

  test('品詞の違う意味を、順番を保ち、意味ごとの元の候補と合わせて返す', async () => {
    const ask = fakeMeanings([
      meaningReply({ candidateNumber: 2, meaning: 'つや、光沢', example: 'It has a polish.' }),
      meaningReply({ candidateNumber: 1, partOfSpeech: 'v', meaning: '磨く' }),
    ])
    const card = await createCard(entry([verb, noun]), ask)

    expect(card.meanings).toEqual([
      {
        partOfSpeech: 'n',
        meaning: 'つや、光沢',
        example: 'It has a polish.',
        blankedExample: 'It has a _.',
        source: { word: 'polish', meaning: 'つや' },
      },
      {
        partOfSpeech: 'v',
        meaning: '磨く',
        example: 'I polish my shoes.',
        blankedExample: 'I _ my shoes.',
        source: { word: 'polish', meaning: '…を『磨く』' },
      },
    ])
  })

  test('2つの意味が同じ候補を元にしてもよい', async () => {
    const ask = fakeMeanings([meaningReply(), meaningReply({ meaning: '洗練させる' })])
    const card = await createCard(entry([verb]), ask)

    expect(card.meanings.map(({ source }) => source?.meaning)).toEqual([
      '…を『磨く』',
      '…を『磨く』',
    ])
  })

  test('4個以上なら、先頭の3つを使う', async () => {
    const ask = fakeMeanings(['一', '二', '三', '四'].map((meaning) => meaningReply({ meaning })))
    const card = await createCard(entry([verb]), ask)

    expect(card.meanings.map(({ meaning }) => meaning)).toEqual(['一', '二', '三'])
  })

  test('辞書にない単語も、複数の意味を持てる', async () => {
    const reply = meaningReply({ candidateNumber: null, ...using('apples') })
    const card = await createCard(entry([], 'apples'), fakeMeanings([reply, reply]))

    expect(card.meanings.map(({ source }) => source)).toEqual([null, null])
  })

  test('意味ごとに、空欄の例文を作る', async () => {
    const ask = fakeMeanings([
      meaningReply({ example: 'He polished it.', usedForm: 'polished', blank: '_ed' }),
      meaningReply({ example: 'She is polishing it.', usedForm: 'polishing', blank: '_ing' }),
    ])
    const card = await createCard(entry([verb]), ask)

    expect(card.meanings.map(({ blankedExample }) => blankedExample)).toEqual([
      'He _ed it.',
      'She is _ing it.',
    ])
  })

  test('意味と例文の中の改行は、空白に置き換える', async () => {
    const ask = fakeClaude({ meaning: '磨く\nつやを出す\n', example: 'I polish.\r\n\nIt shines.' })
    const card = await createCard(entry([verb]), ask)

    expect(card.meanings[0]).toMatchObject({
      meaning: '磨く つやを出す',
      example: 'I polish. It shines.',
      blankedExample: 'I _. It shines.',
    })
  })

  test('意味が0個なら失敗にする', async () => {
    await expect(createCard(entry([verb]), fakeMeanings([]))).rejects.toThrow('意味がありません')
  })

  test.each([
    ['空の意味', { meaning: '' }, '空'],
    ['改行だけの例文', { example: '\n' }, '空'],
    ['範囲外の番号', { candidateNumber: 2 }, '番号'],
    ['使った形が例文にない', { usedForm: 'polished', blank: '_ed' as const }, '例文にありません'],
    ['単語と違う形なのに表記が _', { example: 'I polished it.', usedForm: 'polished' }, '表記'],
  ])('一部の意味だけが%sでも、カードを作らない', async (_name, output, message) => {
    const ask = fakeMeanings([meaningReply(), meaningReply(output)])

    await expect(createCard(entry([verb]), ask)).rejects.toThrow(message)
  })
})

describe('依頼の内容', () => {
  test('単語、見出し語、番号を付けた候補を渡す', async () => {
    let prompt = ''
    const ran = { ...entry([verb], 'ran'), sourceWord: 'run' }
    await createCard(ran, async (request) => {
      prompt = request.prompt
      return fakeClaude(using('ran'))(request)
    })

    expect(prompt).toBe('単語: ran\n見出し語: run\n辞書の候補:\n1. 【v】…を『磨く』')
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
