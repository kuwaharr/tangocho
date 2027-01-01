import Anthropic from '@anthropic-ai/sdk'
import type { CardsError } from '../api-types.ts'

/** 失敗の原因を、画面への応答と、ログに出す内容に変換する */
export function toCardsError(error: unknown): {
  code: CardsError['error']
  status: 500 | 502 | 503
  log: string
} {
  const log = describe(error)

  if (
    error instanceof Anthropic.AuthenticationError ||
    // キーがない
    error instanceof Anthropic.CredentialsError ||
    // キーに改行や全角の文字が混じっていると、SDK は送る前に別のエラーを出す
    hasMalformedKey()
  ) {
    return { code: 'authentication_failed', status: 500, log }
  }
  if (
    error instanceof Anthropic.RateLimitError ||
    error instanceof Anthropic.ServiceUnavailableError ||
    error instanceof Anthropic.OverloadedError
  ) {
    return { code: 'busy', status: 503, log }
  }
  return { code: 'creation_failed', status: 502, log }
}

function hasMalformedKey(): boolean {
  const key = process.env.ANTHROPIC_API_KEY
  return key !== undefined && !/^[\x21-\x7e]*$/.test(key)
}

/** ログに出す内容。API キーが混じらないようにする */
function describe(error: unknown): string {
  if (!(error instanceof Error)) return 'Error'

  let text = `${error.constructor.name}: ${error.message}`
  const key = process.env.ANTHROPIC_API_KEY
  if (key) text = text.replaceAll(key, '***')
  return text.replace(/sk-ant-[\w-]+/g, '***')
}
