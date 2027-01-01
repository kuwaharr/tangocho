import { describe, expect, test } from 'vitest'
import type { Card, Meaning } from '../server/api-types.ts'
import { buildCsv, csvFileName } from './csv.ts'

const HEADER = '#separator:Comma\n#html:false\n#columns:単語,意味,例文\n'

function card(overrides: Partial<Meaning & Pick<Card, 'word'>> = {}): Card {
  const { word = 'polish', ...meaning } = overrides
  return {
    word,
    meanings: [
      {
        partOfSpeech: 'v',
        meaning: '磨く',
        example: 'She polished her shoes.',
        blankedExample: 'She _ed her shoes.',
        source: null,
        ...meaning,
      },
    ],
  }
}

describe('buildCsv', () => {
  test('設定行に続けて、カードを渡した順に、単語、意味、例文の3列で並べる。意味が1つでも品詞を付ける', () => {
    const csv = buildCsv([
      card(),
      card({
        word: 'apple',
        partOfSpeech: 'n',
        meaning: 'りんご',
        example: 'I ate an apple.',
        blankedExample: 'I ate an _.',
      }),
    ])

    expect(csv).toBe(
      HEADER +
        '"polish","v. 磨く","She _ed her shoes."\n' +
        '"apple","n. りんご","I ate an _."\n',
    )
  })

  test('カンマと改行は引用符の中にそのまま残し、二重引用符は2つ重ねる', () => {
    const csv = buildCsv([card({ meaning: '言う,述べる', blankedExample: 'He _ed, "Hello."\nThen left.' })])

    expect(csv).toBe(HEADER + '"polish","v. 言う,述べる","He _ed, ""Hello.""\nThen left."\n')
  })

  test('複数の意味と例文は、項目の中で改行して同じ順に並べ、最後に改行を付けない', () => {
    const csv = buildCsv([
      {
        word: 'polish',
        meanings: [
          { partOfSpeech: 'v', meaning: '磨く、つやを出す', example: 'One.', blankedExample: 'One _.', source: null },
          { partOfSpeech: 'v', meaning: '洗練させる', example: 'Two.', blankedExample: 'Two _.', source: null },
          { partOfSpeech: 'n', meaning: 'つや出し剤、光沢', example: 'Three.', blankedExample: 'Three _.', source: null },
        ],
      },
    ])

    expect(csv).toBe(
      HEADER +
        '"polish","v. 磨く、つやを出す\nv. 洗練させる\nn. つや出し剤、光沢","One _.\nTwo _.\nThree _."\n',
    )
  })

  test('例文は空欄にしたものを入れ、元の例文は入れない', () => {
    const csv = buildCsv([card()])

    expect(csv).toContain('She _ed her shoes.')
    expect(csv).not.toContain('polished')
  })

  test('元にした辞書の候補は出力しない', () => {
    const csv = buildCsv([card({ source: { word: 'polish', meaning: '…を磨く' } })])

    expect(csv).not.toContain('…を磨く')
  })
})

describe('csvFileName', () => {
  test('月、日、時、分、秒が1桁のときは、0で2桁に揃える', () => {
    // new Date の月は0から始まる
    expect(csvFileName(new Date(2027, 0, 2, 3, 4, 5))).toBe('tangocho-20270102-030405.csv')
  })

  test('2桁のときは、そのまま並べる', () => {
    expect(csvFileName(new Date(2026, 11, 31, 15, 30, 59))).toBe('tangocho-20261231-153059.csv')
  })
})
