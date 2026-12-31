import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { type AskClaude, CardReply } from './create-card.ts'

let client: Anthropic | undefined

/** Claude API を呼び出す。費用がかかる */
export const askClaude: AskClaude = async ({ system, prompt }) => {
  // API キーがなくてもサーバーを起動できるよう、最初に使うときに作る。
  // キーは渡さない。SDK が環境変数 ANTHROPIC_API_KEY から読み取る
  client ??= new Anthropic()

  return client.messages.parse({
    model: 'claude-haiku-5-5',
    // 回答の前に考える分も、この上限に含まれる
    max_tokens: 4000,
    system,
    messages: [{ role: 'user', content: prompt }],
    output_config: {
      // 考える量。品質が足りなければ medium に上げる
      effort: 'low',
      format: zodOutputFormat(CardReply),
    },
  })
}
