import type { Card } from '../server/api-types.ts'
import { downloadCsv } from './download-csv.ts'

type Props = {
  /** 画面に表示しているカード。この順に出力する */
  cards: Card[]
  /** 登録する単語のうち、カードがない単語の数 */
  missingCount: number
  isCreating: boolean
}

/** 「CSV を出力」ボタンと、CSV に含まれない単語の数 */
export function ExportSection({ cards, missingCount, isCreating }: Props) {
  return (
    <>
      <p>
        <button
          type="button"
          className="main-action"
          disabled={isCreating || cards.length === 0}
          onClick={() => downloadCsv(cards)}
        >
          CSV を出力
        </button>
      </p>
      {missingCount > 0 && <p className="note">カードがなく、CSV に含まれない単語: {missingCount}語</p>}
    </>
  )
}
