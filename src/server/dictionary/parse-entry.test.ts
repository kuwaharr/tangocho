import { describe, expect, test } from 'vitest'
import { parseLine } from './parse-entry.ts'

const candidates = (body: string) => parseLine(`x\t${body}`).senses.map((sense) => sense.candidate)
const bases = (body: string) => parseLine(`x\t${body}`).senses.flatMap((sense) => sense.bases)
const references = (body: string) =>
  parseLine(`x\t${body}`).senses.flatMap((sense) => sense.references)

describe('1行の変換', () => {
  test('複数の見出し語を分ける', () => {
    expect(parseLine('despatch,dispatch\t送る').headwords).toEqual(['despatch', 'dispatch'])
  })

  test('空白で囲まれた / だけで語義を分ける', () => {
    expect(candidates('1/2の量 / 半分')).toEqual([
      { partsOfSpeech: [], meaning: '1/2の量' },
      { partsOfSpeech: [], meaning: '半分' },
    ])
  })

  test.each([
    ['名', 'n'], ['C', 'n'], ['U', 'n'], ['固', 'n'],
    ['動', 'v'], ['自', 'v'], ['他', 'v'],
    ['形', 'adj'], ['副', 'adv'], ['代', 'pron'], ['前', 'prep'], ['接', 'conj'],
    ['間', 'interj'], ['助', 'aux'], ['冠', 'art'], ['縮', 'contr'],
    ['接頭', 'prefix'], ['接尾', 'suffix'],
  ])('《%s》は%s', (tag, partOfSpeech) => {
    expect(candidates(`《${tag}》意味`)).toEqual([
      { partsOfSpeech: [partOfSpeech], meaning: '意味' },
    ])
  })

  test('複数の品詞を重複なくまとめる', () => {
    expect(candidates('《C》《U》《形》意味')[0]?.partsOfSpeech).toEqual(['n', 'adj'])
  })

  test('発音を取り除き、品詞以外のタグと記号は意味に残す', () => {
    expect(candidates('《C》【ǽpl】《米》《複数形で》『リンゴ』')).toEqual([
      { partsOfSpeech: ['n'], meaning: '《米》《複数形で》『リンゴ』' },
    ])
  })

  test('意味のない語義は除く', () => {
    expect(candidates('《名》')).toEqual([])
  })
})

describe('変化形の語義', () => {
  test.each([
    ['《動》【rǽn】runの過去形', ['run']],
    ['《他》seeの過去', ['see']],
    ['《動》leaveの過去・過去分詞', ['leave']],
    ['《動》drinkの過去,《時に米》過去分詞', ['drink']],
    ['《自》dieの現在分詞', ['die']],
    ['《他》sayの三人称単数現在', ['say']],
    ['be動詞の一人称単数,直説法,現在形', ['be']],
    ['《be の仮定法過去》', ['be']],
    ['(Wideの最上級)', ['Wide']],
    ['《名》W の複数形', ['W']],
    ['abacus(そろばん)の複数形', ['abacus']],
    ['sweep (掃く, 払う, 掃除する) の過去・過去分詞', ['sweep']],
    ['terminus(終着駅, 終点; 目的地(点); 限界)の複数形', ['terminus']],
    ['《C》ax, axeの複数形', ['ax', 'axe']],
    ['《動》diveの過去形(=dived)', ['dive']],
    ['=had, haveの二人称単数・過去形', ['have']],
    ['=couldの二人称単数形', ['could']],
    ['(farの最上級)=farthest', ['far']],
    ['(littleの最上級;比較級はless)', ['little']],
    ['『cilia』の単数形', ['cilia']],
  ])('%s', (body, expected) => {
    expect(bases(body)).toEqual(expected)
  })

  test.each([
    '《形》(『good』 の比較級;最上級は 『best』)『いっそうよい』',
    '《C》支配者たち(master の複数形)',
    '《動》stealの過去分詞・盗まれた',
    '《U》過去時制',
    '《形》(文法で)過去の',
  ])('意味も書かれた語義は対象にしない: %s', (body) => {
    expect(bases(body)).toEqual([])
  })
})

describe('他の語を指す語義', () => {
  test.each([
    ['=dispatch', ['dispatch']],
    ['《英》=lift', ['lift']],
    ['=acquaintance 2', ['acquaintance']],
    ['=artist2', ['artist']],
    ['=ash can(灰入れ)', ['ash can']],
    ['=garbage can / =ash can', ['garbage can', 'ash can']],
    ['=often =oftentimes', ['often', 'oftentimes']],
  ])('%s', (body, expected) => {
    expect(references(body)).toEqual(expected)
  })

  test.each(['=cannotの短縮形', '=funeral home・葬儀場'])('意味もあれば対象にしない: %s', (body) => {
    expect(references(body)).toEqual([])
  })
})
