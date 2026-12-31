import { describe, expect, test } from 'vitest'
import { createDictionary } from './dictionary.ts'
import { loadDictionary } from './load.ts'

const dictionary = createDictionary([
  'IT\t情報技術',
  'It\tイタリアの',
  'it\t《代》それ',
  'May\t5月',
  'MAY\t略',
  'NASA\t米航空宇宙局',
  'Nasa\t人名',
  'ABC\t順1',
  'AbC\t順2',
  'colour,color\t色',
  'run\t《自》走る',
  'read\t読む / readの過去分詞',
  'ran\t《動》runの過去形',
  'see\t《他》見る',
  'saw\t《他》seeの過去 / 《C》のこぎり',
  'ax\t斧',
  'axe\t大斧',
  'axis\t軸',
  'axes\t《C》ax, axeの複数形 / 《C》axisの複数形',
  'gone\tgoの過去分詞',
  'good\t良い',
  'better\t(『good』 の比較級;最上級は 『best』)『いっそうよい』',
  'lie\t横たわる',
  'lay\tlieの過去形 / 置く',
  'laid\tlayの過去・過去分詞',
  'dispatch\t《他》送る',
  'despatch\t=dispatch',
  'dustbin\t=garbage can / =ash can',
  'ashbin\t=dustbin',
  'ash can\tごみ入れ',
  'acquaintance\t知人',
  'acquaintanceship\t=acquaintance 2',
  'loop\t=pool',
  'pool\t=loop',
  'orphan\t=nowhere',
  'van\t有蓋トラック / =boxcar',
])

const meanings = (word: string) =>
  dictionary.lookup(word).input.candidates.map((candidate) => candidate.meaning)

describe('大文字と小文字', () => {
  test.each([
    ['入力どおりに一致する語を使う', 'It', 'It'],
    ['違いを無視するときは、すべて小文字の語を優先する', 'iT', 'it'],
    ['次に、先頭だけが大文字の語を優先する', 'may', 'May'],
    ['先頭だけが大文字の語は、辞書の順序が後でも優先する', 'nasa', 'Nasa'],
    ['どれでもなければ、辞書の順序が先の語を使う', 'abc', 'ABC'],
  ])('%s', (_name, word, matchedWord) => {
    const { input } = dictionary.lookup(word)
    expect(input).toMatchObject({ word, matchedWord, sourceWord: matchedWord })
  })

  test.each(['apples', 'constructor', 'x'.repeat(100_000)])('辞書にない単語', (word) => {
    expect(dictionary.lookup(word)).toEqual({
      input: { word, matchedWord: null, sourceWord: null, candidates: [] },
      bases: [],
      defaultWord: word,
    })
  })
})

describe('複数の見出し語', () => {
  test.each(['colour', 'color'])('それぞれの語で引ける: %s', (word) => {
    expect(dictionary.lookup(word).input).toMatchObject({ word, matchedWord: word })
    expect(meanings(word)).toEqual(['色'])
  })
})

describe('変化形', () => {
  test('他の意味がない語は、基本形を選び、入力した語では基本形の候補を使う', () => {
    const result = dictionary.lookup('ran')

    expect(result.defaultWord).toBe('run')
    expect(result.bases.map((base) => base.word)).toEqual(['run'])
    expect(result.input).toEqual({
      word: 'ran',
      matchedWord: 'ran',
      sourceWord: 'run',
      candidates: [{ partsOfSpeech: ['動詞'], meaning: '走る' }],
    })
  })

  test('他の意味もある語は、入力した語を選び、変化形の語義を候補から除く', () => {
    const result = dictionary.lookup('saw')

    expect(result.defaultWord).toBe('saw')
    expect(result.bases.map((base) => base.word)).toEqual(['see'])
    expect(meanings('saw')).toEqual(['のこぎり'])
  })

  test('複数の基本形を辞書の順に返し、最初の1つを選ぶ', () => {
    const result = dictionary.lookup('axes')

    expect(result.bases.map((base) => base.word)).toEqual(['ax', 'axe', 'axis'])
    expect(result.defaultWord).toBe('ax')
    expect(result.input.sourceWord).toBe('ax')
  })

  test('基本形が辞書になければ提案せず、語義をそのまま候補にする', () => {
    expect(dictionary.lookup('gone')).toMatchObject({ bases: [], defaultWord: 'gone' })
    expect(meanings('gone')).toEqual(['goの過去分詞'])
  })

  test('意味も書かれた語義（better）には提案しない', () => {
    expect(dictionary.lookup('better').bases).toEqual([])
  })

  test('基本形が入力した語そのものなら、提案しない', () => {
    expect(dictionary.lookup('read')).toMatchObject({ bases: [], defaultWord: 'read' })
    expect(meanings('read')).toEqual(['読む'])
  })

  test('提案した基本形には、さらに基本形を提案しない', () => {
    const result = dictionary.lookup('laid')

    expect(result.bases.map((base) => base.word)).toEqual(['lay'])
    expect(result.bases[0]?.candidates.map((c) => c.meaning)).toEqual(['置く'])
  })
})

describe('他の語への参照', () => {
  test.each([
    ['1回の参照', 'despatch', 'dispatch'],
    ['続く参照', 'ashbin', 'ash can'],
    ['末尾の数字がある参照', 'acquaintanceship', 'acquaintance'],
  ])('%s', (_name, word, sourceWord) => {
    const result = dictionary.lookup(word)

    expect(result.input).toMatchObject({ word, matchedWord: word, sourceWord })
    expect(result.defaultWord).toBe(word)
    expect(result.bases).toEqual([])
  })

  test.each(['loop', 'orphan'])('循環や、指す語がない場合は辞書にない単語にする: %s', (word) => {
    expect(dictionary.lookup(word).input).toEqual({
      word,
      matchedWord: null,
      sourceWord: null,
      candidates: [],
    })
  })

  test('一部の語義だけが = の語は、たどらない', () => {
    expect(meanings('van')).toEqual(['有蓋トラック', '=boxcar'])
  })
})

describe('実際の辞書データ', () => {
  const ejdict = loadDictionary()

  test('run', () => {
    const { input, bases } = ejdict.lookup('run')
    expect(input).toMatchObject({ matchedWord: 'run', sourceWord: 'run' })
    expect(input.candidates[0]?.partsOfSpeech).toEqual(['動詞'])
    expect(bases).toEqual([])
  })

  test('ran', () => {
    const result = ejdict.lookup('ran')
    expect(result.defaultWord).toBe('run')
    expect(result.input.sourceWord).toBe('run')
  })

  test('saw', () => {
    const result = ejdict.lookup('saw')
    expect(result.defaultWord).toBe('saw')
    expect(result.bases.map((base) => base.word)).toEqual(['see'])
    expect(result.input.candidates.some((c) => c.meaning.includes('のこぎり'))).toBe(true)
  })

  test.each([
    ['swept', 'sweep'],
    ['termini', 'terminus'],
  ])('補足の付いた変化形 %s', (word, base) => {
    expect(ejdict.lookup(word).defaultWord).toBe(base)
  })

  test('least は、他の意味もあるため選んだまま little を提案し、変化形の語義を除く', () => {
    const { input, bases, defaultWord } = ejdict.lookup('least')

    expect(defaultWord).toBe('least')
    expect(bases.map((base) => base.word)).toEqual(['little'])
    expect(input.candidates.some((c) => c.meaning.includes('littleの最上級'))).toBe(false)
  })

  test('monday', () => {
    expect(ejdict.lookup('monday').input).toMatchObject({
      word: 'monday',
      matchedWord: 'Monday',
      sourceWord: 'Monday',
    })
  })

  test('despatch', () => {
    expect(ejdict.lookup('despatch').input).toMatchObject({
      word: 'despatch',
      matchedWord: 'despatch',
      sourceWord: 'dispatch',
    })
  })
})
