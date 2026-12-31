import { readFileSync } from 'node:fs'
import { createDictionary, type Dictionary } from './dictionary.ts'

/** リポジトリに含めた EJDict（data/ejdict/）を、すべてメモリに読み込む */
export function loadDictionary(): Dictionary {
  const lines = [...'abcdefghijklmnopqrstuvwxyz'].flatMap((letter) => {
    const url = new URL(`../../../data/ejdict/${letter}.txt`, import.meta.url)
    return readFileSync(url, 'utf8').split(/\r?\n/)
  })
  return createDictionary(lines)
}
