import Anthropic from '@anthropic-ai/sdk'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createApp } from './app.ts'
import type { AskClaude } from './cards/create-card.ts'

const KEY = 'sk-ant-test-0123456789'

// 失敗のログは、表示せずに内容だけを確かめる
const log = vi.spyOn(console, 'error')

beforeEach(() => {
  vi.stubEnv('ANTHROPIC_API_KEY', KEY)
  log.mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  log.mockReset()
})

const succeed: AskClaude = async () => ({
  stop_reason: 'end_turn',
  parsed_output: {
    meanings: [
      {
        candidateNumber: 1,
        partOfSpeech: 'n',
        meaning: 'リンゴ',
        example: 'I eat an apple.',
        usedForm: 'apple',
        blank: '_',
      },
    ],
  },
})

function failWith(error: unknown): AskClaude {
  return async () => {
    throw error
  }
}

function postCards(ask: AskClaude, body: string, contentType = 'application/json') {
  return createApp(ask).request('/api/cards', {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body,
  })
}

const apple = JSON.stringify({ word: 'apple' })
const apiError = (status: number) =>
  Anthropic.APIError.generate(status, undefined, `error ${KEY}`, new Headers())

test('辞書を引き直して、カードを返す', async () => {
  // 画面から候補が届いても使わない
  const response = await postCards(succeed, JSON.stringify({ word: 'apple', candidates: [] }))

  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({
    card: {
      word: 'apple',
      meanings: [
        {
          partOfSpeech: 'n',
          meaning: 'リンゴ',
          example: 'I eat an apple.',
          blankedExample: 'I eat an _.',
          source: { word: 'apple', meaning: expect.stringContaining('リンゴ') },
        },
      ],
    },
  })
})

describe('invalid_request', () => {
  test.each([
    ['本文が空', ''],
    ['JSON ではない', 'apple'],
    ['null', 'null'],
    ['word がない', '{}'],
    ['word が文字列ではない', '{"word":["apple"]}'],
    ['単語が空', '{"word":"  "}'],
    ['熟語', '{"word":"look up"}'],
    ['複数の単語', '{"word":"apple\\nbook"}'],
  ])('%s', async (_name, body) => {
    const ask = vi.fn(succeed)
    const response = await postCards(ask, body)

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'invalid_request' })
    expect(ask).not.toHaveBeenCalled()
  })

  test('JSON と明示していないリクエストでは、Claude を呼び出さない', async () => {
    const ask = vi.fn(succeed)
    const response = await postCards(ask, apple, 'text/plain')

    expect(response.status).toBe(400)
    expect(ask).not.toHaveBeenCalled()
  })
})

describe('作成の失敗', () => {
  test.each([
    ['キーがない', new Anthropic.CredentialsError('no key'), 500, 'authentication_failed'],
    ['キーが正しくない', apiError(401), 500, 'authentication_failed'],
    ['利用量の制限', apiError(429), 503, 'busy'],
    ['混雑', apiError(529), 503, 'busy'],
    ['一時停止', apiError(503), 503, 'busy'],
    ['サーバーの異常', apiError(500), 502, 'creation_failed'],
    ['通信の失敗', new Anthropic.APIConnectionError({ message: 'offline' }), 502, 'creation_failed'],
    ['その他の例外', new Error(`boom ${KEY}`), 502, 'creation_failed'],
  ])('%s', async (_name, error, status, code) => {
    const response = await postCards(failWith(error), apple)
    const text = await response.text()

    expect(response.status).toBe(status)
    expect(JSON.parse(text)).toEqual({ error: code })
    expect(text).not.toContain(KEY)
    // ログには単語とエラーの内容を出し、キーは出さない
    const logged = log.mock.calls.join('\n')
    expect(logged).toContain('apple')
    expect(logged).toContain((error as Error).constructor.name)
    expect(logged).not.toContain(KEY)
  })

  test('キーの形が壊れている場合は authentication_failed', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', `${KEY}\nextra`)
    const response = await postCards(failWith(new TypeError('invalid header')), apple)

    expect(await response.json()).toEqual({ error: 'authentication_failed' })
  })

  test('使えない応答は creation_failed', async () => {
    const cutOff: AskClaude = async () => ({ stop_reason: 'max_tokens', parsed_output: null })
    const response = await postCards(cutOff, apple)

    expect(response.status).toBe(502)
    expect(await response.json()).toEqual({ error: 'creation_failed' })
  })
})
