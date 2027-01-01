import { type SubmitEvent, useRef, useState } from 'react'
import { LookupResults } from './LookupResults.tsx'
import { selectLine } from './select-line.ts'
import { type SubmitResult, submitWords } from './submit-words.ts'

export function App() {
  const [text, setText] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [result, setResult] = useState<SubmitResult | null>(null)
  // カードを表示する場所。左の操作の区切りがカードに重ならないように、2列の枠の外に置く
  const [cardArea, setCardArea] = useState<HTMLDivElement | null>(null)

  const textarea = useRef<HTMLTextAreaElement>(null)

  async function handleSubmit(event: SubmitEvent) {
    // ブラウザの標準の動作（ページの再読み込み）を止める
    event.preventDefault()

    // 前回の結果を、今回の結果と間違えないように消す
    setResult(null)
    setIsSending(true)
    setResult(await submitWords(text))
    setIsSending(false)
  }

  return (
    <main>
      <h1>tangocho</h1>

      {/* 左に入力と操作、右に単語の確認を並べる（style.css の .layout） */}
      <div className="layout">
        <section className="step input">
          <h2>単語の入力</h2>
          <form onSubmit={handleSubmit}>
            <p>
              <label htmlFor="words">英単語（1行に1つ）</label>
            </p>
            <textarea
              id="words"
              ref={textarea}
              spellCheck={false}
              autoCapitalize="off"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <p>
              <button type="submit" disabled={isSending}>
                {isSending ? '送信中' : '送信'}
              </button>
            </p>
          </form>
          <div aria-live="polite">
            {result && result.status !== 'accepted' && (
              <div className="error">
                <InputError
                  result={result}
                  onSelectLine={(line) => selectLine(textarea.current!, line)}
                />
              </div>
            )}
          </div>
        </section>

        {/* 単語の確認、操作、カード。受け付けた場合だけ表示する */}
        {result?.status === 'accepted' && (
          <LookupResults results={result.results} cardArea={cardArea} />
        )}
      </div>
      <div ref={setCardArea} />
    </main>
  )
}

/** 単語を受け付けられなかった理由 */
function InputError({
  result,
  onSelectLine,
}: {
  result: Exclude<SubmitResult, { status: 'accepted' }>
  onSelectLine: (line: number) => void
}) {
  switch (result.status) {
    case 'invalid_lines':
      return (
        <>
          <p>次の行を直してください。使える文字は、英字、ハイフン、アポストロフィです。</p>
          <ul className="error-lines">
            {result.lines.map(({ line, text }) => (
              <li key={line}>
                <button type="button" className="line-link" onClick={() => onSelectLine(line)}>
                  {line}. {text}
                </button>
              </li>
            ))}
          </ul>
        </>
      )
    case 'no_words':
      return <p>単語がありません。1つ以上入力してください。</p>
    case 'too_many_words':
      return (
        <p>
          一度に入力できる単語は{result.limit}語までです。今の入力は{result.count}語あります。
        </p>
      )
    case 'failed':
      return <p>送信に失敗しました。サーバーが起動しているか確かめてください。</p>
  }
}
