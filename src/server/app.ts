import { Hono } from 'hono'

export const app = new Hono()

// 画面と通信できることを確かめる仮の API。単語の API を作るときに置き換える
app.get('/api/health', (c) => c.json({ ok: true }))
