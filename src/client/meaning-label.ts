import type { Meaning } from '../server/api-types.ts'

/** 画面と CSV で使う、品詞を付けた意味（例: 「v. 磨く、つやを出す」） */
export function labeledMeaning({ partOfSpeech, meaning }: Meaning): string {
  return `${partOfSpeech}. ${meaning}`
}
